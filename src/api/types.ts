export interface ApiModelConfig {
  id: string
  speed?: string | null
}

export interface ApiAgentSkillRef {
  skill_id: string
  type?: string
  version?: string | null
}

export interface ApiMcpServerRef {
  name: string
  type?: string
  url: string
}

export interface ApiAgentSummary {
  id: string
  name: string
  description?: string | null
  model?: ApiModelConfig | null
  version: number
  archived_at?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export interface ApiAgentDetail extends ApiAgentSummary {
  system?: string | null
  tools?: Record<string, unknown>[]
  mcp_servers?: ApiMcpServerRef[]
  skills?: ApiAgentSkillRef[]
  metadata?: Record<string, unknown>
}

export interface ApiAgentListResponse {
  agents: ApiAgentSummary[]
  next_page?: string | null
}

export interface ApiAgentCreateRequest {
  name: string
  model: string
  description?: string | null
  system?: string | null
  skills?: ApiAgentSkillRef[]
  enabled_tools?: string[]
  mcp_servers?: ApiMcpServerRef[]
}

export interface ApiAgentUpdateRequest {
  version: number
  system?: string | null
  skills?: ApiAgentSkillRef[]
  enabled_tools?: string[]
  mcp_servers?: ApiMcpServerRef[]
}

export interface ApiSkillSummary {
  id: string
  display_title?: string | null
  latest_version?: string | null
  source?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export interface ApiSkillListResponse {
  skills: ApiSkillSummary[]
  next_page?: string | null
}

export interface ApiSkillCreateFile {
  path: string
  content: string
}

export interface ApiSkillCreateRequest {
  display_title?: string | null
  files: ApiSkillCreateFile[]
}

export interface ApiSkillVersionSummary {
  version: string
  id: string
  name: string
  description?: string | null
  directory: string
  created_at: string
}

export interface ApiSkillSaveResponse {
  skill_id: string
  version: ApiSkillVersionSummary
}

export interface ApiSkillVersionListResponse {
  versions: ApiSkillVersionSummary[]
  next_page?: string | null
}

export interface ApiSkillTemplateResponse {
  files: ApiSkillCreateFile[]
}

export interface ApiSkillFileNode {
  path: string
  is_binary: boolean
  size: number
  content?: string | null
}

export interface ApiSkillFilesResponse {
  skill_id: string
  version: string
  files: ApiSkillFileNode[]
}

export interface ApiSkillFileEdit {
  path: string
  content: string
}

export interface ApiSkillSaveRequest {
  base_version: string
  edits?: ApiSkillFileEdit[]
  deletes?: string[]
}

export interface ApiFileSummary {
  id: string
  filename: string
  mime_type: string
  size_bytes: number
  downloadable?: boolean | null
  created_at: string
}

export interface ApiFileListResponse {
  files: ApiFileSummary[]
  has_more?: boolean | null
  last_id?: string | null
}

export interface ApiEnvironmentSummary {
  id: string
  name: string
  description?: string | null
  config?: Record<string, unknown> | null
  scope?: string | null
  archived_at?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export interface ApiEnvironmentListResponse {
  environments: ApiEnvironmentSummary[]
  next_page?: string | null
}

export interface ApiEnvironmentCreateRequest {
  name: string
  description?: string | null
}

export interface ApiVaultSummary {
  id: string
  display_name?: string | null
  archived_at?: string | null
  created_at: string
  updated_at: string
}

export interface ApiVaultListResponse {
  vaults: ApiVaultSummary[]
  next_page?: string | null
}

export interface ApiVaultCreateRequest {
  display_name: string
}

export type ApiCredentialType = 'mcp_oauth' | 'static_bearer' | 'environment_variable'

export interface ApiCredentialCreateRequest {
  type: ApiCredentialType
  display_name?: string | null
  mcp_server_url?: string | null
  access_token?: string | null
  token?: string | null
  secret_name?: string | null
  secret_value?: string | null
}

export interface ApiCredentialSummary {
  id: string
  vault_id: string
  display_name?: string | null
  auth: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface ApiCredentialListResponse {
  credentials: ApiCredentialSummary[]
  next_page?: string | null
}

export interface ApiSessionSummary {
  id: string
  title?: string | null
  status: string
  agent_id: string
  agent_name?: string | null
  environment_id: string
  created_at: string
  updated_at: string
  archived_at?: string | null
}

export interface ApiSessionListResponse {
  sessions: ApiSessionSummary[]
  next_page?: string | null
}

export interface ApiSessionCreateRequest {
  agent_id: string
  title?: string | null
  vault_ids?: string[]
}

export interface ApiSessionDetail extends ApiSessionSummary {
  resources?: Record<string, unknown>[]
  usage?: Record<string, unknown>
  stats?: Record<string, unknown>
  vault_ids?: string[]
  metadata?: Record<string, unknown>
}

export interface ApiSessionEventOut {
  id?: string | null
  type: string
  role: string
  kind: string
  processed_at?: string | null
  text?: string | null
  name?: string | null
  server_name?: string | null
  input?: Record<string, unknown> | null
  tool_use_id?: string | null
  is_error?: boolean | null
  status?: string | null
  detail?: unknown
  error?: unknown
}

export interface ApiSessionEventListResponse {
  events: ApiSessionEventOut[]
  next_page?: string | null
}

export interface ApiAgentToolOptions {
  tools: string[]
}

export interface ApiCopilotSessionOut {
  id: string
  status: string
}

export interface ApiCopilotSendMessageRequest {
  text: string
}

export type ApiUserRole = 'admin' | 'user'

export interface ApiUserOut {
  id: string
  tenant_id: string
  email: string
  role: ApiUserRole
  is_active: boolean
  created_at: string
  last_login_at?: string | null
}

export interface ApiUserListResponse {
  users: ApiUserOut[]
}

export interface ApiUserCreateRequest {
  email: string
  password: string
  role?: ApiUserRole
}

export interface ApiUserUpdateRequest {
  role?: ApiUserRole | null
  is_active?: boolean | null
}

export interface ApiTenantOut {
  id: string
  name: string
  anthropic_api_key_configured: boolean
  anthropic_api_key_last4?: string | null
}

export interface ApiSetTenantKeyRequest {
  anthropic_api_key: string
}

export interface ApiAuthResponse {
  token: string
  user: ApiUserOut
}

export interface ApiLoginRequest {
  email: string
  password: string
}

export interface ApiSignupRequest {
  tenant_name: string
  email: string
  password: string
}

export interface ApiAuditUserSummary {
  user_id: string
  email: string
  input_tokens: number
  output_tokens: number
  cache_creation_input_tokens: number
  cache_read_input_tokens: number
  agents_created: number
  skills_created: number
  sessions_created: number
  copilot_messages: number
}

export interface ApiAuditSummaryResponse {
  rows: ApiAuditUserSummary[]
}

export interface ApiAuditLogOut {
  id: string
  user_id?: string | null
  user_email?: string | null
  action: string
  resource_type?: string | null
  resource_id?: string | null
  resource_name?: string | null
  input_tokens?: number | null
  output_tokens?: number | null
  cache_creation_input_tokens?: number | null
  cache_read_input_tokens?: number | null
  extra?: Record<string, unknown> | null
  created_at: string
}

export interface ApiAuditLogListResponse {
  items: ApiAuditLogOut[]
  next_offset?: number | null
}

export interface ApiSessionFileAttachRequest {
  file_id: string
  mount_path?: string | null
}

export interface ApiSessionFileOut {
  id: string
  session_id: string
  file_id: string
  mount_path?: string | null
  created_at: string
}
