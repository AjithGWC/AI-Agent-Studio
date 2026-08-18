import type {
  ApiAgentCreateRequest,
  ApiAgentDetail,
  ApiAgentListResponse,
  ApiAgentUpdateRequest,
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
  ApiSessionListResponse,
  ApiSkillCreateRequest,
  ApiSkillListResponse,
  ApiSkillSaveResponse,
  ApiVaultCreateRequest,
  ApiVaultListResponse,
  ApiVaultSummary,
} from './types'

// In dev, requests go through the Vite proxy at /api (see vite.config.ts) so the
// browser calls same-origin and avoids CORS entirely; the proxy forwards to
// VITE_API_BASE_URL server-to-server. Production builds call the API directly,
// which requires the backend to send proper CORS headers.
const BASE_URL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY || ''

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (API_KEY) headers.set('X-Anthropic-Api-Key', API_KEY)
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, 'Unable to reach the API. Check that the server is running and VITE_API_BASE_URL is correct.')
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = await response.json()
      if (typeof body?.detail === 'string') message = body.detail
      else if (Array.isArray(body?.detail) && body.detail[0]?.msg) message = body.detail[0].msg
    } catch {
      // ignore body parse failures
    }
    throw new ApiError(response.status, message)
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const api = {
  agents: {
    list: (params: { includeArchived?: boolean } = {}) =>
      request<ApiAgentListResponse>(`/agents?limit=100${params.includeArchived ? '&include_archived=true' : ''}`),
    get: (id: string) => request<ApiAgentDetail>(`/agents/${id}`),
    create: (body: ApiAgentCreateRequest) =>
      request<ApiAgentDetail>('/agents', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: ApiAgentUpdateRequest) =>
      request<ApiAgentDetail>(`/agents/${id}`, { method: 'POST', body: JSON.stringify(body) }),
    archive: (id: string) => request<ApiAgentDetail>(`/agents/${id}/archive`, { method: 'POST' }),
  },
  sessions: {
    list: (params: { agentId?: string } = {}) =>
      request<ApiSessionListResponse>(`/sessions?limit=50${params.agentId ? `&agent_id=${params.agentId}` : ''}`),
    create: (body: ApiSessionCreateRequest) =>
      request<ApiSessionDetail>('/sessions', { method: 'POST', body: JSON.stringify(body) }),
    events: (sessionId: string) => request<ApiSessionEventListResponse>(`/sessions/${sessionId}/events?limit=50`),
  },
  skills: {
    list: () => request<ApiSkillListResponse>('/skills?limit=100'),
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
}
