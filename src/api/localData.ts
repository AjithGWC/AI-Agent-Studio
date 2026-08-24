import sampleData from '../data.json'
import type {
  ApiAgentCreateRequest,
  ApiAgentDetail,
  ApiAgentListResponse,
  ApiAgentToolOptions,
  ApiAgentUpdateRequest,
  ApiAuditLogListResponse,
  ApiAuditSummaryResponse,
  ApiAuthResponse,
  ApiCopilotSendMessageRequest,
  ApiCopilotSessionOut,
  ApiCredentialCreateRequest,
  ApiCredentialListResponse,
  ApiCredentialSummary,
  ApiEnvironmentCreateRequest,
  ApiEnvironmentListResponse,
  ApiEnvironmentSummary,
  ApiFileListResponse,
  ApiFileSummary,
  ApiLoginRequest,
  ApiSessionCreateRequest,
  ApiSessionDetail,
  ApiSessionEventListResponse,
  ApiSessionEventOut,
  ApiSessionFileAttachRequest,
  ApiSessionFileOut,
  ApiSessionListResponse,
  ApiSetTenantKeyRequest,
  ApiSignupRequest,
  ApiSkillCreateRequest,
  ApiSkillFileNode,
  ApiSkillFilesResponse,
  ApiSkillListResponse,
  ApiSkillSaveRequest,
  ApiSkillSaveResponse,
  ApiSkillSummary,
  ApiSkillTemplateResponse,
  ApiSkillVersionListResponse,
  ApiSkillVersionSummary,
  ApiTenantOut,
  ApiUserCreateRequest,
  ApiUserListResponse,
  ApiUserOut,
  ApiUserUpdateRequest,
  ApiVaultCreateRequest,
  ApiVaultListResponse,
  ApiVaultSummary,
} from './types'
import { ApiError } from './errors'

// A small curated catalog used only to make the local demo copilot able to
// "suggest" a connector by name — the real backend has no connector registry
// (agent.mcp_servers is freeform), so this exists purely for the sample data.
const CONNECTOR_CATALOG: { keyword: string; name: string; url: string }[] = [
  { keyword: 'slack', name: 'Slack', url: 'https://mcp.slack.com' },
  { keyword: 'zendesk', name: 'Zendesk', url: 'https://mcp.zendesk.com' },
  { keyword: 'gmail', name: 'Gmail', url: 'https://mcp.gmail.com' },
  { keyword: 'github', name: 'GitHub', url: 'https://mcp.github.com' },
  { keyword: 'notion', name: 'Notion', url: 'https://mcp.notion.com' },
  { keyword: 'stripe', name: 'Stripe', url: 'https://mcp.stripe.com' },
]

const TOOL_OPTIONS = ['read', 'write', 'bash', 'web_search', 'web_fetch', 'code_execution']

// Mirrors the real backend's "agent_toolset" policy shape: everything off by
// default, with per-tool overrides listing what's actually enabled.
function toolsFromEnabled(enabledTools: string[]): Record<string, unknown>[] {
  return [
    {
      type: 'agent_toolset_20260401',
      default_config: { enabled: false },
      configs: enabledTools.map((name) => ({ name, enabled: true })),
    },
  ]
}

// Deep-clone the sample data so mutations during a session never touch the
// imported module (and therefore never leak across a hot-reload boundary).
const store = structuredClone(sampleData) as {
  agents: ApiAgentDetail[]
  skills: ApiSkillSummary[]
  files: ApiFileSummary[]
  environments: ApiEnvironmentSummary[]
  vaults: ApiVaultSummary[]
  credentials: Record<string, ApiCredentialSummary[]>
  sessions: ApiSessionDetail[]
}

const copilotSessions = new Map<string, ApiSessionEventOut[]>()

// skillId -> version -> files, plus the version history list — the sample
// data only carries a summary row per skill, so file bundles and version
// history exist purely in memory for the local demo backend.
const skillVersionsStore = new Map<string, ApiSkillVersionSummary[]>()
const skillFilesStore = new Map<string, Map<string, ApiSkillFileNode[]>>()

// The sample data's pre-seeded skills only carry a summary row (id/title/
// latest_version) with no file bundle behind them — synthesize a version 1
// with placeholder content the first time one is opened, so the editor has
// something real to load instead of a 404.
function seedLocalSkillVersion(skillId: string): void {
  if (skillVersionsStore.has(skillId)) return
  const skill = store.skills.find((s) => s.id === skillId)
  if (!skill) return
  const version = skill.latest_version ?? '1'
  const now = skill.updated_at ?? new Date(0).toISOString()
  const slug = (skill.display_title ?? skillId).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const path = `${slug || skillId}/SKILL.md`
  skillVersionsStore.set(skillId, [
    { version, id: skillId, name: skill.display_title ?? skillId, description: null, directory: slug || skillId, created_at: now },
  ])
  skillFilesStore.set(skillId, new Map([[version, [{ path, is_binary: false, size: 0, content: `---\nname: ${slug || skillId}\ndescription: ${skill.display_title ?? skillId}\n---\n\nTODO` }]]]))
}

function id(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

function notFound(kind: string, targetId: string): never {
  throw new ApiError(404, `${kind} "${targetId}" not found in local sample data.`)
}

export const localApi = {
  agents: {
    list: async (params: { includeArchived?: boolean } = {}): Promise<ApiAgentListResponse> => ({
      agents: store.agents.filter((a) => params.includeArchived || !a.archived_at),
    }),
    get: async (agentId: string): Promise<ApiAgentDetail> => {
      const agent = store.agents.find((a) => a.id === agentId)
      if (!agent) notFound('Agent', agentId)
      return agent
    },
    create: async (body: ApiAgentCreateRequest): Promise<ApiAgentDetail> => {
      const now = new Date().toISOString()
      const agent: ApiAgentDetail = {
        id: id('agent'),
        name: body.name,
        description: body.description ?? null,
        model: { id: body.model },
        version: 1,
        archived_at: null,
        created_at: now,
        updated_at: now,
        system: body.system ?? null,
        tools: toolsFromEnabled(body.enabled_tools ?? []),
        mcp_servers: body.mcp_servers ?? [],
        skills: body.skills ?? [],
        metadata: {},
      }
      store.agents.unshift(agent)
      return agent
    },
    update: async (agentId: string, body: ApiAgentUpdateRequest): Promise<ApiAgentDetail> => {
      const agent = store.agents.find((a) => a.id === agentId)
      if (!agent) notFound('Agent', agentId)
      if (body.system !== undefined) agent.system = body.system
      if (body.skills !== undefined) agent.skills = body.skills ?? []
      if (body.mcp_servers !== undefined) agent.mcp_servers = body.mcp_servers ?? []
      if (body.enabled_tools !== undefined) agent.tools = toolsFromEnabled(body.enabled_tools ?? [])
      agent.version = body.version + 1
      agent.updated_at = new Date().toISOString()
      return agent
    },
    archive: async (agentId: string): Promise<ApiAgentDetail> => {
      const agent = store.agents.find((a) => a.id === agentId)
      if (!agent) notFound('Agent', agentId)
      agent.archived_at = new Date().toISOString()
      return agent
    },
    toolOptions: async (): Promise<ApiAgentToolOptions> => ({ tools: TOOL_OPTIONS }),
  },
  sessions: {
    list: async (params: { agentId?: string } = {}): Promise<ApiSessionListResponse> => ({
      sessions: store.sessions.filter((s) => !params.agentId || s.agent_id === params.agentId),
    }),
    create: async (body: ApiSessionCreateRequest): Promise<ApiSessionDetail> => {
      const now = new Date().toISOString()
      const agent = store.agents.find((a) => a.id === body.agent_id)
      const session: ApiSessionDetail = {
        id: id('session'),
        title: body.title ?? null,
        status: 'running',
        agent_id: body.agent_id,
        agent_name: agent?.name ?? null,
        environment_id: store.environments[0]?.id ?? '',
        created_at: now,
        updated_at: now,
        archived_at: null,
        vault_ids: body.vault_ids ?? [],
      }
      store.sessions.unshift(session)
      return session
    },
    events: async (): Promise<ApiSessionEventListResponse> => ({ events: [] }),
    attachFile: async (sessionId: string, body: ApiSessionFileAttachRequest): Promise<ApiSessionFileOut> => ({
      id: id('sess-file'),
      session_id: sessionId,
      file_id: body.file_id,
      mount_path: body.mount_path ?? null,
      created_at: new Date().toISOString(),
    }),
    streamSession: async (
      _sessionId: string,
      _messageToSend: string | null,
      _callbacks: {
        onEvent: (event: ApiSessionEventOut) => void
        signal?: AbortSignal
      },
    ): Promise<void> => {},
  },
  skills: {
    list: async (): Promise<ApiSkillListResponse> => ({ skills: store.skills }),
    get: async (skillId: string): Promise<ApiSkillSummary> => {
      const skill = store.skills.find((s) => s.id === skillId)
      if (!skill) notFound('Skill', skillId)
      return skill
    },
    template: async (): Promise<ApiSkillTemplateResponse> => ({
      files: [
        {
          path: 'my-new-skill/SKILL.md',
          content:
            '---\nname: my-new-skill\ndescription: Describe what this skill does and when it should be used.\n---\n\n# My New Skill\n\nExplain how to use this skill here.\n',
        },
      ],
    }),
    versions: async (skillId: string): Promise<ApiSkillVersionListResponse> => {
      seedLocalSkillVersion(skillId)
      return { versions: skillVersionsStore.get(skillId) ?? [] }
    },
    versionFiles: async (skillId: string, version: string): Promise<ApiSkillFilesResponse> => {
      seedLocalSkillVersion(skillId)
      const files = skillFilesStore.get(skillId)?.get(version)
      if (!files) notFound('Skill version', `${skillId}@${version}`)
      return { skill_id: skillId, version, files }
    },
    saveFiles: async (skillId: string, body: ApiSkillSaveRequest): Promise<ApiSkillSaveResponse> => {
      const skill = store.skills.find((s) => s.id === skillId)
      if (!skill) notFound('Skill', skillId)
      const baseFiles = skillFilesStore.get(skillId)?.get(body.base_version) ?? []
      const deletes = new Set(body.deletes ?? [])
      const edits = new Map((body.edits ?? []).map((e) => [e.path, e.content]))
      const basePaths = baseFiles.map((f) => f.path).filter((p) => !deletes.has(p))
      const addedPaths = Array.from(edits.keys()).filter((p) => !basePaths.includes(p))
      const paths = [...basePaths, ...addedPaths]
      const files: ApiSkillFileNode[] = paths.map((path) => {
        const content = edits.has(path) ? edits.get(path)! : baseFiles.find((f) => f.path === path)?.content ?? ''
        return { path, is_binary: false, size: content.length, content }
      })

      const now = new Date().toISOString()
      const nextVersion = String((skillVersionsStore.get(skillId)?.length ?? 0) + 1)
      const versionSummary: ApiSkillVersionSummary = {
        version: nextVersion,
        id: skillId,
        name: skill.display_title ?? skillId,
        description: null,
        directory: files[0]?.path.split('/')[0] ?? '',
        created_at: now,
      }
      skillVersionsStore.set(skillId, [versionSummary, ...(skillVersionsStore.get(skillId) ?? [])])
      const versionMap = skillFilesStore.get(skillId) ?? new Map()
      versionMap.set(nextVersion, files)
      skillFilesStore.set(skillId, versionMap)
      skill.latest_version = nextVersion
      skill.updated_at = now

      return { skill_id: skillId, version: versionSummary }
    },
    create: async (body: ApiSkillCreateRequest): Promise<ApiSkillSaveResponse> => {
      const now = new Date().toISOString()
      const skillId = id('skill')
      const skill: ApiSkillSummary = {
        id: skillId,
        display_title: body.display_title ?? null,
        latest_version: '1',
        source: 'Manual entry',
        created_at: now,
        updated_at: now,
      }
      store.skills.unshift(skill)

      const files: ApiSkillFileNode[] = body.files.map((f) => ({
        path: f.path,
        is_binary: false,
        size: f.content.length,
        content: f.content,
      }))
      const versionSummary: ApiSkillVersionSummary = {
        version: '1',
        id: skillId,
        name: body.display_title ?? skillId,
        description: null,
        directory: files[0]?.path.split('/')[0] ?? '',
        created_at: now,
      }
      skillVersionsStore.set(skillId, [versionSummary])
      skillFilesStore.set(skillId, new Map([['1', files]]))

      return { skill_id: skillId, version: versionSummary }
    },
    delete: async (skillId: string): Promise<void> => {
      store.skills = store.skills.filter((s) => s.id !== skillId)
      skillVersionsStore.delete(skillId)
      skillFilesStore.delete(skillId)
    },
  },
  files: {
    list: async (): Promise<ApiFileListResponse> => ({ files: store.files }),
    upload: async (file: File): Promise<ApiFileSummary> => {
      const summary: ApiFileSummary = {
        id: id('file'),
        filename: file.name,
        mime_type: file.type || 'application/octet-stream',
        size_bytes: file.size,
        downloadable: true,
        created_at: new Date().toISOString(),
      }
      store.files.unshift(summary)
      return summary
    },
    delete: async (fileId: string): Promise<void> => {
      store.files = store.files.filter((f) => f.id !== fileId)
    },
  },
  environments: {
    list: async (): Promise<ApiEnvironmentListResponse> => ({ environments: store.environments }),
    create: async (body: ApiEnvironmentCreateRequest): Promise<ApiEnvironmentSummary> => {
      const now = new Date().toISOString()
      const env: ApiEnvironmentSummary = {
        id: id('env'),
        name: body.name,
        description: body.description ?? null,
        config: {},
        scope: 'Custom',
        archived_at: null,
        created_at: now,
        updated_at: now,
      }
      store.environments.unshift(env)
      return env
    },
  },
  vaults: {
    list: async (): Promise<ApiVaultListResponse> => ({ vaults: store.vaults }),
    create: async (body: ApiVaultCreateRequest): Promise<ApiVaultSummary> => {
      const now = new Date().toISOString()
      const vault: ApiVaultSummary = {
        id: id('vault'),
        display_name: body.display_name,
        archived_at: null,
        created_at: now,
        updated_at: now,
      }
      store.vaults.unshift(vault)
      store.credentials[vault.id] = []
      return vault
    },
    credentials: async (vaultId: string): Promise<ApiCredentialListResponse> => ({
      credentials: store.credentials[vaultId] ?? [],
    }),
    addCredential: async (vaultId: string, body: ApiCredentialCreateRequest): Promise<ApiCredentialSummary> => {
      const now = new Date().toISOString()
      const credential: ApiCredentialSummary = {
        id: id('cred'),
        vault_id: vaultId,
        display_name: body.display_name ?? null,
        auth: { type: body.type },
        created_at: now,
        updated_at: now,
      }
      const list = store.credentials[vaultId] ?? []
      list.unshift(credential)
      store.credentials[vaultId] = list
      const vault = store.vaults.find((v) => v.id === vaultId)
      if (vault) vault.updated_at = now
      return credential
    },
  },
  auth: {
    login: async (body: ApiLoginRequest): Promise<ApiAuthResponse> => {
      const user: ApiUserOut = {
        id: 'usr-1',
        tenant_id: 'ten-default',
        email: body.email,
        role: 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
      }
      return { token: `local-token-${Date.now()}`, user }
    },
    signup: async (body: ApiSignupRequest): Promise<ApiAuthResponse> => {
      const user: ApiUserOut = {
        id: id('usr'),
        tenant_id: id('ten'),
        email: body.email,
        role: 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
      }
      return { token: `local-token-${Date.now()}`, user }
    },
    logout: async (): Promise<void> => undefined,
    me: async (): Promise<ApiUserOut> => ({
      id: 'usr-1',
      tenant_id: 'ten-default',
      email: 'alex@agentstudio.io',
      role: 'admin',
      is_active: true,
      created_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
    }),
  },
  tenants: {
    me: async (): Promise<ApiTenantOut> => ({
      id: 'ten-default',
      name: 'Primary Workspace',
      anthropic_api_key_configured: true,
      anthropic_api_key_last4: '8f2a',
    }),
    setAnthropicKey: async (body: ApiSetTenantKeyRequest): Promise<ApiTenantOut> => ({
      id: 'ten-default',
      name: 'Primary Workspace',
      anthropic_api_key_configured: true,
      anthropic_api_key_last4: body.anthropic_api_key.slice(-4),
    }),
  },
  users: {
    list: async (): Promise<ApiUserListResponse> => ({
      users: [
        {
          id: 'usr-1',
          tenant_id: 'ten-default',
          email: 'alex@agentstudio.io',
          role: 'admin',
          is_active: true,
          created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
          last_login_at: new Date().toISOString(),
        },
        {
          id: 'usr-2',
          tenant_id: 'ten-default',
          email: 'sarah.chen@agentstudio.io',
          role: 'admin',
          is_active: true,
          created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
          last_login_at: new Date().toISOString(),
        },
        {
          id: 'usr-3',
          tenant_id: 'ten-default',
          email: 'marcus.v@agentstudio.io',
          role: 'user',
          is_active: true,
          created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
          last_login_at: new Date().toISOString(),
        },
      ],
    }),
    create: async (body: ApiUserCreateRequest): Promise<ApiUserOut> => ({
      id: id('usr'),
      tenant_id: 'ten-default',
      email: body.email,
      role: body.role ?? 'user',
      is_active: true,
      created_at: new Date().toISOString(),
      last_login_at: null,
    }),
    update: async (userId: string, body: ApiUserUpdateRequest): Promise<ApiUserOut> => ({
      id: userId,
      tenant_id: 'ten-default',
      email: 'user@agentstudio.io',
      role: body.role ?? 'user',
      is_active: body.is_active ?? true,
      created_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
    }),
  },
  auditLogs: {
    summary: async (): Promise<ApiAuditSummaryResponse> => ({
      rows: [
        {
          user_id: 'usr-1',
          email: 'alex@agentstudio.io',
          input_tokens: 142000,
          output_tokens: 48500,
          cache_creation_input_tokens: 6500,
          cache_read_input_tokens: 22000,
          agents_created: 4,
          skills_created: 6,
          sessions_created: 18,
          copilot_messages: 42,
        },
        {
          user_id: 'usr-2',
          email: 'sarah.chen@agentstudio.io',
          input_tokens: 88500,
          output_tokens: 31200,
          cache_creation_input_tokens: 3800,
          cache_read_input_tokens: 12000,
          agents_created: 2,
          skills_created: 3,
          sessions_created: 11,
          copilot_messages: 25,
        },
      ],
    }),
    list: async (): Promise<ApiAuditLogListResponse> => ({
      items: [
        {
          id: 'aud-1',
          created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
          user_id: 'usr-1',
          user_email: 'alex@agentstudio.io',
          action: 'agent.create',
          resource_name: 'Customer Support Triager',
          input_tokens: 4200,
          output_tokens: 1150,
        },
        {
          id: 'aud-2',
          created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
          user_id: 'usr-2',
          user_email: 'sarah.chen@agentstudio.io',
          action: 'skill.create',
          resource_name: 'PDF Extraction Know-How',
          input_tokens: 1850,
          output_tokens: 420,
        },
      ],
    }),
  },
  copilot: {
    createSession: async (): Promise<ApiCopilotSessionOut> => {
      const sessionId = id('copilot')
      copilotSessions.set(sessionId, [])
      return { id: sessionId, status: 'active' }
    },
    sendMessage: async (sessionId: string, body: ApiCopilotSendMessageRequest): Promise<unknown> => {
      const events = copilotSessions.get(sessionId)
      if (!events) notFound('Copilot session', sessionId)
      const now = () => new Date().toISOString()

      events.push({ type: 'message', role: 'user', kind: 'text', text: body.text, processed_at: now() })

      const lower = body.text.toLowerCase()
      const suggestedSkills = store.skills.filter(
        (s) => s.display_title && lower.includes(s.display_title.toLowerCase()),
      )
      const suggestedConnectors = CONNECTOR_CATALOG.filter((c) => lower.includes(c.keyword))

      for (const skill of suggestedSkills) {
        events.push({
          type: 'tool_use',
          role: 'assistant',
          kind: 'tool_use',
          name: 'attach_skill',
          input: { skill_id: skill.id, display_title: skill.display_title },
          processed_at: now(),
        })
      }
      for (const connector of suggestedConnectors) {
        events.push({
          type: 'tool_use',
          role: 'assistant',
          kind: 'tool_use',
          name: 'attach_connector',
          input: { name: connector.name, url: connector.url },
          processed_at: now(),
        })
      }

      // Check if drafting an agent or capability
      if (
        lower.includes('skill') ||
        lower.includes('capability') ||
        lower.includes('policy') ||
        lower.includes('guideline')
      ) {
        events.push({
          type: 'draft',
          role: 'assistant',
          kind: 'draft',
          name: 'propose_skill',
          input: {
            display_title: 'Support Resolution Guide',
            skill_md_content:
              '---\nname: support-resolution-guide\ndescription: Instructions and policies for resolving customer tickets\n---\n\n# Support Resolution Guide\n\nWhen assisting customers:\n1. Verify customer account status and recent actions.\n2. Search relevant documentation for known incident resolutions.\n3. Draft a polite, clear response and update ticket status.',
          },
          processed_at: now(),
        })
      } else {
        // Emit draft agent package
        events.push({
          type: 'draft',
          role: 'assistant',
          kind: 'draft',
          name: 'propose_agent_package',
          input: {
            name: 'Customer Support Triager',
            model: 'claude-opus-4-5',
            description: 'Triages customer tickets and coordinates resolution across team channels.',
            system_prompt:
              'You are an autonomous customer support triage agent. Analyze inbound tickets by urgency and sentiment, route issues to appropriate Slack channels, and search the knowledge base for existing solutions before proposing replies.',
            enabled_tools: ['read', 'web_search'],
            mcp_servers: suggestedConnectors.map((c) => ({ name: c.name, url: c.url })),
            skills: suggestedSkills.map((s) => ({ display_title: s.display_title || s.id })),
          },
          processed_at: now(),
        })
      }

      const summary =
        suggestedSkills.length || suggestedConnectors.length
          ? `Based on that, I've drafted and auto-filled the instructions, capabilities (${[...suggestedSkills.map((s) => s.display_title)].join(', ') || 'none'}), and connectors (${[...suggestedConnectors.map((c) => c.name)].join(', ') || 'none'}) directly into the canvas.`
          : "I've drafted a complete agent configuration based on your description and applied it to the builder."

      events.push({ type: 'message', role: 'assistant', kind: 'text', text: summary, processed_at: now() })
      return undefined
    },
    events: async (sessionId: string): Promise<ApiSessionEventListResponse> => {
      const events = copilotSessions.get(sessionId)
      if (!events) notFound('Copilot session', sessionId)
      return { events }
    },
    listFiles: async (): Promise<ApiFileListResponse> => ({ files: store.files }),
    uploadFile: async (file: File): Promise<ApiFileSummary> => {
      const created: ApiFileSummary = {
        id: id('file'),
        filename: file.name,
        mime_type: file.type || 'application/octet-stream',
        size_bytes: file.size,
        downloadable: true,
        created_at: new Date().toISOString(),
      }
      store.files.unshift(created)
      return created
    },
    attachFile: async (sessionId: string, body: ApiSessionFileAttachRequest): Promise<ApiSessionFileOut> => ({
      id: id('cop-file'),
      session_id: sessionId,
      file_id: body.file_id,
      mount_path: body.mount_path ?? null,
      created_at: new Date().toISOString(),
    }),
    streamSession: async (
      sessionId: string,
      messageToSend: string | null,
      callbacks: {
        onEvent: (event: ApiSessionEventOut) => void
        onDraft?: (draftEvent: ApiSessionEventOut) => void
        signal?: AbortSignal
      },
    ): Promise<void> => {
      if (messageToSend != null) {
        await localApi.copilot.sendMessage(sessionId, { text: messageToSend })
      }
      const res = await localApi.copilot.events(sessionId)
      for (const evt of res.events) {
        callbacks.onEvent(evt)
        if (
          evt.kind === 'draft' ||
          evt.name === 'propose_agent_package' ||
          (evt as any).action === 'propose_agent_package' ||
          (evt as any).action === 'propose_skill'
        ) {
          callbacks.onDraft?.(evt)
        }
      }
    },
  },
}
