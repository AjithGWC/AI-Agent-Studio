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
  ApiSkillListResponse,
  ApiSkillSaveResponse,
  ApiSkillSummary,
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
  },
  skills: {
    list: async (): Promise<ApiSkillListResponse> => ({ skills: store.skills }),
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
      return {
        skill_id: skillId,
        version: {
          version: '1',
          id: skillId,
          name: body.display_title ?? skillId,
          description: null,
          directory: body.files[0]?.path ?? '',
          created_at: now,
        },
      }
    },
    delete: async (skillId: string): Promise<void> => {
      store.skills = store.skills.filter((s) => s.id !== skillId)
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

      const summary =
        suggestedSkills.length || suggestedConnectors.length
          ? `Based on that, I'd suggest attaching ${[...suggestedSkills.map((s) => s.display_title), ...suggestedConnectors.map((c) => c.name)].join(', ')}. Use the Attach buttons above to add them to the canvas.`
          : "I didn't recognize a specific capability or connector in that — try naming one from the library, or describe the task and I'll do my best to match one."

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
  },
}
