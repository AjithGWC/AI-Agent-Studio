import { useState, useMemo } from 'react'

function formatDate(iso: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

function formatTokens(n: number | null | undefined) {
  return compactNumber.format(n || 0)
}

interface UserSummary {
  user_id: string
  email: string
  input_tokens: number
  output_tokens: number
  cache_read_input_tokens: number
  cache_creation_input_tokens: number
  agents_created: number
  skills_created: number
  sessions_created: number
  copilot_messages: number
}

interface AuditItem {
  id: string
  created_at: string
  user_id: string
  user_email: string
  action: string
  resource_id?: string
  resource_name?: string
  input_tokens?: number | null
  output_tokens?: number | null
}

const INITIAL_SUMMARY: UserSummary[] = [
  {
    user_id: 'usr-1',
    email: 'alex@agentstudio.io',
    input_tokens: 142000,
    output_tokens: 48500,
    cache_read_input_tokens: 22000,
    cache_creation_input_tokens: 6500,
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
    cache_read_input_tokens: 12000,
    cache_creation_input_tokens: 3800,
    agents_created: 2,
    skills_created: 3,
    sessions_created: 11,
    copilot_messages: 25,
  },
  {
    user_id: 'usr-3',
    email: 'marcus.v@agentstudio.io',
    input_tokens: 45000,
    output_tokens: 15400,
    cache_read_input_tokens: 5200,
    cache_creation_input_tokens: 1200,
    agents_created: 1,
    skills_created: 2,
    sessions_created: 6,
    copilot_messages: 14,
  },
]

const INITIAL_ITEMS: AuditItem[] = [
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
  {
    id: 'aud-3',
    created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    user_id: 'usr-1',
    user_email: 'alex@agentstudio.io',
    action: 'session.create',
    resource_name: 'Live Test Session #412',
    input_tokens: 12400,
    output_tokens: 3800,
  },
  {
    id: 'aud-4',
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    user_id: 'usr-3',
    user_email: 'marcus.v@agentstudio.io',
    action: 'vault.create',
    resource_name: 'Staging API Keys Vault',
    input_tokens: null,
    output_tokens: null,
  },
  {
    id: 'aud-5',
    created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    user_id: 'usr-2',
    user_email: 'sarah.chen@agentstudio.io',
    action: 'copilot.message',
    resource_name: 'Agent Canvas Copilot',
    input_tokens: 3200,
    output_tokens: 890,
  },
  {
    id: 'aud-6',
    created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    user_id: 'usr-1',
    user_email: 'alex@agentstudio.io',
    action: 'file.upload',
    resource_name: 'product_specs_2026.pdf',
    input_tokens: null,
    output_tokens: null,
  },
]

export function AuditLogPage() {
  const [summary] = useState<UserSummary[]>(INITIAL_SUMMARY)
  const [items] = useState<AuditItem[]>(INITIAL_ITEMS)
  const [userFilter, setUserFilter] = useState('')
  const [actionFilter, setActionFilter] = useState('')

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (userFilter && it.user_id !== userFilter) return false
      if (actionFilter && it.action !== actionFilter) return false
      return true
    })
  }, [items, userFilter, actionFilter])

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Audit log</h1>
          <p className="page-subtitle">
            Every agent created, conversation run, and connector added in this workspace — plus how many tokens each teammate has used.
          </p>
        </div>
      </div>

      {summary && summary.length > 0 && (
        <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 28 }}>
          {summary.map((row) => (
            <div key={row.user_id} className="stat-tile panel" style={{ padding: 16 }}>
              <div className="stat-value mono" style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-h)', marginBottom: 12 }}>
                {row.email}
              </div>
              <div className="audit-stat-rows">
                <div className="audit-stat-row">
                  <span>Total tokens</span>
                  <strong title={(row.input_tokens + row.output_tokens).toLocaleString()}>
                    {formatTokens(row.input_tokens + row.output_tokens)}
                  </strong>
                </div>
                <div className="audit-stat-row">
                  <span>Input tokens</span>
                  <strong title={row.input_tokens.toLocaleString()}>{formatTokens(row.input_tokens)}</strong>
                </div>
                <div className="audit-stat-row">
                  <span>Output tokens</span>
                  <strong title={row.output_tokens.toLocaleString()}>{formatTokens(row.output_tokens)}</strong>
                </div>
                <div className="audit-stat-row">
                  <span>Cache read</span>
                  <strong title={row.cache_read_input_tokens.toLocaleString()}>
                    {formatTokens(row.cache_read_input_tokens)}
                  </strong>
                </div>
                <div className="audit-stat-row">
                  <span>Cache write</span>
                  <strong title={row.cache_creation_input_tokens.toLocaleString()}>
                    {formatTokens(row.cache_creation_input_tokens)}
                  </strong>
                </div>
              </div>
              <div className="audit-stat-rows audit-stat-rows-divider">
                <div className="audit-stat-row">
                  <span>Agents created</span>
                  <strong>{row.agents_created}</strong>
                </div>
                <div className="audit-stat-row">
                  <span>Capabilities created</span>
                  <strong>{row.skills_created}</strong>
                </div>
                <div className="audit-stat-row">
                  <span>Conversations</span>
                  <strong>{row.sessions_created}</strong>
                </div>
                <div className="audit-stat-row">
                  <span>Copilot messages</span>
                  <strong>{row.copilot_messages}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 style={{ fontSize: 18, marginBottom: 14 }}>Activity</h2>
      <div className="actions" style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <select
          className="text-input"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          style={{ width: 220 }}
        >
          <option value="">All users</option>
          {summary?.map((row) => (
            <option key={row.user_id} value={row.user_id}>
              {row.email}
            </option>
          ))}
        </select>
        <select
          className="text-input"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          style={{ width: 240 }}
        >
          <option value="">All actions</option>
          <option value="agent.create">Agent created</option>
          <option value="agent.update">Agent updated</option>
          <option value="agent.archive">Agent archived</option>
          <option value="skill.create">Capability created</option>
          <option value="skill.update">Capability updated</option>
          <option value="skill.delete">Capability deleted</option>
          <option value="session.create">Conversation started</option>
          <option value="session.message">Conversation turn</option>
          <option value="copilot.session.create">Copilot conversation started</option>
          <option value="copilot.message">Copilot turn</option>
          <option value="file.upload">File uploaded</option>
          <option value="vault.create">Credential group created</option>
          <option value="credential.create">Credential added</option>
          <option value="environment.create">Workspace environment created</option>
          <option value="auth.login">Login</option>
          <option value="auth.signup">Signup</option>
          <option value="user.create">User invited</option>
          <option value="user.update">User updated</option>
        </select>
      </div>

      {filteredItems.length === 0 ? (
        <p className="hint" style={{ color: 'var(--text-muted)', fontSize: 13 }}>Nothing matches yet.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Action</th>
              <th>Resource</th>
              <th>Tokens</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((it) => (
              <tr key={it.id}>
                <td className="mini-list-time">{formatDate(it.created_at)}</td>
                <td className="mono">{it.user_email || '—'}</td>
                <td>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--accent-light)' }}>
                    {it.action}
                  </span>
                </td>
                <td style={{ fontWeight: 500 }}>{it.resource_name || it.resource_id || '—'}</td>
                <td
                  className="mono"
                  title={
                    it.input_tokens != null
                      ? `${it.input_tokens.toLocaleString()} in / ${it.output_tokens?.toLocaleString()} out`
                      : undefined
                  }
                >
                  {it.input_tokens != null
                    ? `${formatTokens(it.input_tokens)} in / ${formatTokens(it.output_tokens)} out`
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
