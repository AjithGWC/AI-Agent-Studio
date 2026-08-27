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
  ApiSkillFilesResponse,
  ApiSkillListResponse,
  ApiSkillSaveRequest,
  ApiSkillSaveResponse,
  ApiSkillSummary,
  ApiSkillTemplateResponse,
  ApiSkillVersionListResponse,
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
import { localApi } from './localData'
import { store } from '../store/store'
import { disconnect } from '../store/apiKeySlice'

export { ApiError }

const USE_LOCAL_DATA = import.meta.env.VITE_DATA_SOURCE === 'local'

export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8000'
).replace(/\/$/, '')

function getAuthToken(): string | null {
  try {
    const raw = sessionStorage.getItem('agent-manager-auth')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.token) return parsed.token
    }
  } catch {
    // fallback
  }
  return localStorage.getItem('agent-studio.api-key') || import.meta.env.VITE_ANTHROPIC_API_KEY || null
}

function handleAuthExpiry(): void {
  sessionStorage.removeItem('agent-manager-auth')
  store.dispatch(disconnect())
}

// The logged-in session lives in sessionStorage; if it's gone (cleared
// manually, or the tab's session expired) the workspace shouldn't keep
// navigating between views on the stale Redux/localStorage api-key alone.
export function hasActiveSession(): boolean {
  try {
    const raw = sessionStorage.getItem('agent-manager-auth')
    if (!raw) return false
    return !!JSON.parse(raw)?.token
  } catch {
    return false
  }
}

// Calls made before a session exists (signing in/up) must bypass the check below.
const AUTH_EXEMPT_PATHS = ['/auth/login', '/auth/signup']

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (!AUTH_EXEMPT_PATHS.includes(path) && !hasActiveSession()) {
    handleAuthExpiry()
    throw new ApiError(401, 'Your session has expired. Please sign in again.')
  }

  const headers = new Headers(init?.headers)
  const token = getAuthToken()

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
    headers.set('X-Anthropic-Api-Key', token)
  }
  headers.set('ngrok-skip-browser-warning', 'true')

  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, `Unable to reach the API at ${API_BASE}. Check that the backend server is running.`)
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = await response.json()
      if (typeof body?.message === 'string') message = body.message
      else if (typeof body?.detail?.message === 'string') message = body.detail.message
      else if (typeof body?.detail === 'string') message = body.detail
      else if (Array.isArray(body?.detail) && body.detail[0]?.msg) message = body.detail[0].msg
    } catch {
      // ignore body parse failures
    }
    if (response.status === 401) handleAuthExpiry()
    throw new ApiError(response.status, message)
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

function buildQuery(params?: Record<string, unknown>): string {
  if (!params) return ''
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      searchParams.set(key, String(val))
    }
  })
  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

const liveApi = {
  auth: {
    login: (body: ApiLoginRequest) =>
      request<ApiAuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    signup: (body: ApiSignupRequest) =>
      request<ApiAuthResponse>('/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
    logout: () => request<void>('/auth/logout', { method: 'POST' }),
    me: () => request<ApiUserOut>('/auth/me'),
  },
  tenants: {
    me: () => request<ApiTenantOut>('/tenants/me'),
    setAnthropicKey: (body: ApiSetTenantKeyRequest) =>
      request<ApiTenantOut>('/tenants/me/anthropic-key', { method: 'PATCH', body: JSON.stringify(body) }),
  },
  users: {
    list: () => request<ApiUserListResponse>('/users'),
    create: (body: ApiUserCreateRequest) =>
      request<ApiUserOut>('/users', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: ApiUserUpdateRequest) =>
      request<ApiUserOut>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  },
  auditLogs: {
    summary: () => request<ApiAuditSummaryResponse>('/audit-logs/summary'),
    list: (params?: { user_id?: string; action?: string; limit?: number; offset?: number }) =>
      request<ApiAuditLogListResponse>(`/audit-logs${buildQuery(params)}`),
  },
  agents: {
    list: (params: { includeArchived?: boolean } = {}) =>
      request<ApiAgentListResponse>(`/agents?limit=100${params.includeArchived ? '&include_archived=true' : ''}`),
    get: (id: string) => request<ApiAgentDetail>(`/agents/${id}`),
    create: (body: ApiAgentCreateRequest) =>
      request<ApiAgentDetail>('/agents', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: ApiAgentUpdateRequest) =>
      request<ApiAgentDetail>(`/agents/${id}`, { method: 'POST', body: JSON.stringify(body) }),
    archive: (id: string) => request<ApiAgentDetail>(`/agents/${id}/archive`, { method: 'POST' }),
    toolOptions: () => request<ApiAgentToolOptions>('/agents/_tool_options'),
  },
  sessions: {
    list: (params: { agentId?: string } = {}) =>
      request<ApiSessionListResponse>(`/sessions?limit=50${params.agentId ? `&agent_id=${params.agentId}` : ''}`),
    create: (body: ApiSessionCreateRequest) =>
      request<ApiSessionDetail>('/sessions', { method: 'POST', body: JSON.stringify(body) }),
    events: (sessionId: string) => request<ApiSessionEventListResponse>(`/sessions/${sessionId}/events?limit=50`),
    attachFile: (sessionId: string, body: ApiSessionFileAttachRequest) =>
      request<ApiSessionFileOut>(`/sessions/${sessionId}/files`, { method: 'POST', body: JSON.stringify(body) }),
    streamSession: async (
      sessionId: string,
      messageToSend: string | null,
      callbacks: {
        onEvent: (event: ApiSessionEventOut) => void
        signal?: AbortSignal
      },
    ): Promise<void> => {
      if (!hasActiveSession()) {
        handleAuthExpiry()
        throw new ApiError(401, 'Your session has expired. Please sign in again.')
      }

      const token = getAuthToken()
      const headers = new Headers({
        'ngrok-skip-browser-warning': 'true',
        Accept: 'text/event-stream',
      })
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }

      if (messageToSend != null) {
        await request(`/sessions/${sessionId}/events`, {
          method: 'POST',
          body: JSON.stringify({ text: messageToSend }),
          signal: callbacks.signal,
        })
      }

      let streamRes: Response
      try {
        streamRes = await fetch(`${API_BASE}/sessions/${sessionId}/stream`, {
          headers,
          signal: callbacks.signal,
        })
      } catch {
        const res = await request<ApiSessionEventListResponse>(`/sessions/${sessionId}/events?limit=50`, {
          signal: callbacks.signal,
        })
        for (const evt of res.events) {
          callbacks.onEvent(evt)
        }
        return
      }

      if (streamRes.status === 401) {
        handleAuthExpiry()
        return
      }

      if (!streamRes.ok || !streamRes.body) {
        const res = await request<ApiSessionEventListResponse>(`/sessions/${sessionId}/events?limit=50`, {
          signal: callbacks.signal,
        })
        for (const evt of res.events) {
          callbacks.onEvent(evt)
        }
        return
      }

      const reader = streamRes.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('data:')) {
            const jsonStr = trimmed.slice(5).trim()
            if (!jsonStr || jsonStr === '[DONE]') continue
            try {
              const evt = JSON.parse(jsonStr) as ApiSessionEventOut
              callbacks.onEvent(evt)
              if (evt.kind === 'status' && (evt.status === 'idle' || evt.status === 'terminated')) {
                return
              }
            } catch {
              // ignore parse error
            }
          }
        }
      }
    },
  },
  skills: {
    list: () => request<ApiSkillListResponse>('/skills?limit=100'),
    get: (id: string) => request<ApiSkillSummary>(`/skills/${id}`),
    template: () => request<ApiSkillTemplateResponse>('/skills/_template'),
    versions: (id: string) => request<ApiSkillVersionListResponse>(`/skills/${id}/versions?limit=100`),
    versionFiles: (id: string, version: string) =>
      request<ApiSkillFilesResponse>(`/skills/${id}/versions/${version}/files`),
    saveFiles: (id: string, body: ApiSkillSaveRequest) =>
      request<ApiSkillSaveResponse>(`/skills/${id}/files`, { method: 'PUT', body: JSON.stringify(body) }),
    create: (body: ApiSkillCreateRequest) =>
      request<ApiSkillSaveResponse>('/skills', { method: 'POST', body: JSON.stringify(body) }),
    delete: (id: string) => request<void>(`/skills/${id}`, { method: 'DELETE' }),
  },
  files: {
    list: () => request<ApiFileListResponse>('/files?limit=100'),
    upload: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return request<ApiFileSummary>('/files', { method: 'POST', body: form })
    },
    delete: (id: string) => request<void>(`/files/${id}`, { method: 'DELETE' }),
  },
  environments: {
    list: () => request<ApiEnvironmentListResponse>('/environments?limit=100'),
    create: (body: ApiEnvironmentCreateRequest) =>
      request<ApiEnvironmentSummary>('/environments', { method: 'POST', body: JSON.stringify(body) }),
  },
  vaults: {
    list: () => request<ApiVaultListResponse>('/vaults?limit=100'),
    create: (body: ApiVaultCreateRequest) =>
      request<ApiVaultSummary>('/vaults', { method: 'POST', body: JSON.stringify(body) }),
    credentials: (vaultId: string) => request<ApiCredentialListResponse>(`/vaults/${vaultId}/credentials?limit=100`),
    addCredential: (vaultId: string, body: ApiCredentialCreateRequest) =>
      request<ApiCredentialSummary>(`/vaults/${vaultId}/credentials`, { method: 'POST', body: JSON.stringify(body) }),
  },
  copilot: {
    createSession: () => request<ApiCopilotSessionOut>('/copilot/sessions', { method: 'POST' }),
    sendMessage: (sessionId: string, body: ApiCopilotSendMessageRequest) =>
      request<unknown>(`/copilot/sessions/${sessionId}/events`, { method: 'POST', body: JSON.stringify(body) }),
    events: (sessionId: string) =>
      request<ApiSessionEventListResponse>(`/copilot/sessions/${sessionId}/events`),
    listFiles: () => request<ApiFileListResponse>('/copilot/files'),
    uploadFile: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return request<ApiFileSummary>('/copilot/files', { method: 'POST', body: form })
    },
    attachFile: (sessionId: string, body: ApiSessionFileAttachRequest) =>
      request<ApiSessionFileOut>(`/copilot/sessions/${sessionId}/files`, { method: 'POST', body: JSON.stringify(body) }),
    streamSession: async (
      sessionId: string,
      messageToSend: string | null,
      callbacks: {
        onEvent: (event: ApiSessionEventOut) => void
        onDraft?: (draftEvent: ApiSessionEventOut) => void
        signal?: AbortSignal
      },
    ): Promise<void> => {
      if (!hasActiveSession()) {
        handleAuthExpiry()
        throw new ApiError(401, 'Your session has expired. Please sign in again.')
      }

      const token = getAuthToken()
      const headers = new Headers({
        'ngrok-skip-browser-warning': 'true',
        Accept: 'text/event-stream',
      })
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }

      if (messageToSend != null) {
        await request(`/copilot/sessions/${sessionId}/events`, {
          method: 'POST',
          body: JSON.stringify({ text: messageToSend }),
          signal: callbacks.signal,
        })
      }

      let streamRes: Response
      try {
        streamRes = await fetch(`${API_BASE}/copilot/sessions/${sessionId}/stream`, {
          headers,
          signal: callbacks.signal,
        })
      } catch {
        // Fallback: single call to events
        const res = await request<ApiSessionEventListResponse>(`/copilot/sessions/${sessionId}/events`, {
          signal: callbacks.signal,
        })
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
        return
      }

      if (streamRes.status === 401) {
        handleAuthExpiry()
        return
      }

      if (!streamRes.ok || !streamRes.body) {
        const res = await request<ApiSessionEventListResponse>(`/copilot/sessions/${sessionId}/events`, {
          signal: callbacks.signal,
        })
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
        return
      }

      const reader = streamRes.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('data:')) {
            const jsonStr = trimmed.slice(5).trim()
            if (!jsonStr || jsonStr === '[DONE]') continue
            try {
              const evt = JSON.parse(jsonStr) as ApiSessionEventOut
              if (
                evt.kind === 'draft' ||
                evt.name === 'propose_agent_package' ||
                (evt as any).action === 'propose_agent_package' ||
                (evt as any).action === 'propose_skill'
              ) {
                callbacks.onDraft?.(evt)
              }
              callbacks.onEvent(evt)
              if (evt.kind === 'status' && (evt.status === 'idle' || evt.status === 'terminated')) {
                return
              }
            } catch {
              // ignore parse failure
            }
          }
        }
      }
    },
  },
}

export const api = USE_LOCAL_DATA ? localApi : liveApi
