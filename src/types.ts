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

export type ViewName =
  | 'dashboard'
  | 'agents'
  | 'agent-builder'
  | 'skills'
  | 'files'
  | 'environments'
  | 'vaults'
