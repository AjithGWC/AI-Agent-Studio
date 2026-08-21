export type AgentStatus = 'Active' | 'Archived'

export interface AgentConnector {
  name: string
  url: string
  type?: string
}

export interface Agent {
  id: string
  name: string
  description: string | null
  model: string
  version: number
  status: AgentStatus
  instructions: string | null
  skillIds: string[]
  connectors: AgentConnector[]
  enabledTools: string[]
  updated_at: string
}

export interface Skill {
  id: string
  display_title: string
  source: string
  updated_at: string
}

export interface FileAsset {
  id: string
  name: string
  type: string
  updated_at: string
}

export type VaultStatus = 'Active' | 'Archived'

export interface Vault {
  id: string
  name: string
  status: VaultStatus
  secretCount: number | null
  updated_at: string
}

export interface Environment {
  id: string
  name: string
  type: string
  updated_at: string
}

export interface Session {
  id: string
  status: string
  started_at: string
}

export type ActivityType = 'Agent' | 'Capability'

export interface ActivityItem {
  id: string
  type: ActivityType
  name: string
  updated_at: string
}

export type UserRole = 'Owner' | 'Admin' | 'Developer' | 'Viewer'
export type UserStatus = 'Active' | 'Invited' | 'Suspended'

export interface WorkspaceUser {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  avatarUrl?: string
  lastActive: string
  twoFactorEnabled: boolean
}

export type AuditActionType = 'Agent' | 'Security' | 'Credential' | 'Capability' | 'System'
export type AuditStatus = 'Success' | 'Warning' | 'Denied' | 'Info'

export interface AuditLogEntry {
  id: string
  action: string
  type: AuditActionType
  actor: {
    name: string
    email: string
    ip: string
  }
  resource: string
  status: AuditStatus
  timestamp: string
  details?: string
}

export interface WorkspaceSettings {
  name: string
  slug: string
  defaultModel: string
  timeoutSeconds: number
  enforce2FA: boolean
  mcpSandboxing: boolean
  webhookUrl: string
  retentionDays: number
}

export type ViewName =
  | 'dashboard'
  | 'agents'
  | 'agent-builder'
  | 'skills'
  | 'files'
  | 'environments'
  | 'vaults'
  | 'users'
  | 'audit'
  | 'settings'
