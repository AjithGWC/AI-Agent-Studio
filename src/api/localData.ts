import sampleData from '../data.json'
import type {
  ApiAgentCreateRequest,
  ApiAgentDetail,
  ApiAgentListResponse,
  ApiAgentToolOptions,
  ApiAgentUpdateRequest,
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
  ApiSessionCreateRequest,
  ApiSessionDetail,
  ApiSessionEventListResponse,
  ApiSessionEventOut,
  ApiSessionListResponse,
  ApiSkillCreateRequest,
  ApiSkillListResponse,
  ApiSkillSaveResponse,
  ApiSkillSummary,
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
  },
}
