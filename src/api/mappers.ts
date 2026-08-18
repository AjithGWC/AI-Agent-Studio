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

export function mapAgent(raw: ApiAgentSummary | ApiAgentDetail): Agent {
  const detail = raw as ApiAgentDetail
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description ?? null,
    model: raw.model?.id ?? 'Unknown',
    version: raw.version,
    status: raw.archived_at ? 'Archived' : 'Active',
    instructions: detail.system ?? null,
    skillIds: detail.skills?.map((s) => s.skill_id) ?? [],
    updated_at: raw.updated_at ?? raw.created_at ?? new Date(0).toISOString(),
  }
}

export function mapSkill(raw: ApiSkillSummary): Skill {
  return {
    id: raw.id,
    display_title: raw.display_title ?? raw.id,
    source: raw.source ?? 'Unknown',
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
