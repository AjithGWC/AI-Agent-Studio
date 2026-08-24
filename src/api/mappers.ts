import type { Agent, Environment, FileAsset, Session, Skill, Vault } from '../types'
import type {
  ApiAgentDetail,
  ApiAgentSummary,
  ApiEnvironmentSummary,
  ApiFileSummary,
  ApiSessionSummary,
  ApiSkillSummary,
  ApiVaultSummary,
} from './types'

function extensionFromFilename(filename: string): string {
  const parts = filename.split('.')
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : 'FILE'
}

// Anthropic's toolset config can go either direction — "everything on except
// these" (default_config.enabled: true, configs lists the exceptions) or
// "everything off except these" (default_config.enabled: false, configs
// lists what's turned on, which is what this app's own create/update always
// writes). Resolving against the full tool-name universe handles both
// conventions instead of assuming the allow-list one.
export function extractEnabledTools(tools: Record<string, unknown>[] | undefined, allToolNames: string[]): string[] {
  const entry = (tools ?? []).find((t) => t.type === 'agent_toolset_20260401') as
    | { default_config?: { enabled?: boolean }; configs?: { name: string; enabled: boolean }[] }
    | undefined
  if (!entry) return []
  const defaultEnabled = !!entry.default_config?.enabled
  const overrides = new Map((entry.configs ?? []).map((c) => [c.name, !!c.enabled]))
  return allToolNames.filter((name) => (overrides.has(name) ? overrides.get(name)! : defaultEnabled))
}

export function mapAgent(raw: ApiAgentSummary | ApiAgentDetail, toolOptions: string[]): Agent {
  const detail = raw as ApiAgentDetail
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description ?? null,
    model: raw.model?.id ?? 'Unknown',
    version: raw.version,
    status: raw.archived_at ? 'Archived' : 'Active',
    instructions: detail.system ?? null,
    skills: detail.skills?.map((s) => ({ id: s.skill_id, version: s.version ?? null })) ?? [],
    connectors: detail.mcp_servers?.map((m) => ({ name: m.name, url: m.url, type: m.type })) ?? [],
    enabledTools: extractEnabledTools(detail.tools, toolOptions),
    updated_at: raw.updated_at ?? raw.created_at ?? new Date(0).toISOString(),
  }
}

export function mapSkill(raw: ApiSkillSummary): Skill {
  return {
    id: raw.id,
    display_title: raw.display_title ?? raw.id,
    source: raw.source ?? 'Unknown',
    latestVersion: raw.latest_version ?? null,
    updated_at: raw.updated_at ?? raw.created_at ?? new Date(0).toISOString(),
  }
}

export function mapFile(raw: ApiFileSummary): FileAsset {
  return {
    id: raw.id,
    name: raw.filename,
    type: extensionFromFilename(raw.filename),
    updated_at: raw.created_at,
  }
}

export function mapEnvironment(raw: ApiEnvironmentSummary): Environment {
  return {
    id: raw.id,
    name: raw.name,
    type: raw.scope ?? 'Custom',
    updated_at: raw.updated_at ?? raw.created_at ?? new Date(0).toISOString(),
  }
}

export function mapVault(raw: ApiVaultSummary, secretCount: number | null): Vault {
  return {
    id: raw.id,
    name: raw.display_name ?? raw.id,
    status: raw.archived_at ? 'Archived' : 'Active',
    secretCount,
    updated_at: raw.updated_at ?? raw.created_at,
  }
}

export function mapSession(raw: ApiSessionSummary): Session {
  return {
    id: raw.id,
    status: raw.status,
    started_at: raw.created_at,
  }
}
