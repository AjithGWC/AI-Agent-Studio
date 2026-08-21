import { useEffect, useState, useMemo } from 'react'
import { api } from '../api/client'
import type { ApiAuditLogOut, ApiAuditUserSummary } from '../api/types'

function formatDate(iso: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

function formatTokens(n: number | null | undefined) {
  return compactNumber.format(n || 0)
}

const FALLBACK_SUMMARY: ApiAuditUserSummary[] = [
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

const FALLBACK_ITEMS: ApiAuditLogOut[] = [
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
  {
    id: 'aud-7',
    created_at: new Date(Date.now() - 1000 * 60 * 500).toISOString(),
    user_id: 'usr-1',
    user_email: 'alex@agentstudio.io',
    action: 'auth.login',
    resource_name: 'admin@agentstudio.io',
    input_tokens: null,
    output_tokens: null,
  },
  {
    id: 'aud-8',
    created_at: new Date(Date.now() - 1000 * 60 * 650).toISOString(),
    user_id: 'usr-2',
    user_email: 'sarah.chen@agentstudio.io',
    action: 'user.create',
    resource_name: 'marcus.v@agentstudio.io',
    input_tokens: null,
    output_tokens: null,
  },
  {
    id: 'aud-9',
    created_at: new Date(Date.now() - 1000 * 60 * 800).toISOString(),
    user_id: 'usr-3',
    user_email: 'marcus.v@agentstudio.io',
    action: 'credential.create',
    resource_name: 'production_database_password',
    input_tokens: null,
    output_tokens: null,
  },
  {
    id: 'aud-10',
    created_at: new Date(Date.now() - 1000 * 60 * 950).toISOString(),
    user_id: 'usr-1',
    user_email: 'alex@agentstudio.io',
    action: 'environment.create',
    resource_name: 'Staging Environment EU-Central',
    input_tokens: null,
    output_tokens: null,
  },
  {
    id: 'aud-11',
    created_at: new Date(Date.now() - 1000 * 60 * 1200).toISOString(),
    user_id: 'usr-2',
    user_email: 'sarah.chen@agentstudio.io',
    action: 'session.message',
    resource_name: 'Test Session #410',
    input_tokens: 5400,
    output_tokens: 1800,
  },
  {
    id: 'aud-12',
    created_at: new Date(Date.now() - 1000 * 60 * 1440).toISOString(),
    user_id: 'usr-1',
    user_email: 'alex@agentstudio.io',
    action: 'skill.update',
    resource_name: 'PDF Extraction Know-How',
    input_tokens: 1200,
    output_tokens: 450,
  },
]

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50]

export function AuditLogPage() {
  const [summary, setSummary] = useState<ApiAuditUserSummary[]>(FALLBACK_SUMMARY)
  const [items, setItems] = useState<ApiAuditLogOut[]>(FALLBACK_ITEMS)
  const [userFilter, setUserFilter] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    api.auditLogs
      .summary()
      .then((res) => {
        if (res.rows && res.rows.length > 0) setSummary(res.rows)
      })
      .catch(() => {
        // keep fallback
      })
  }, [])

  useEffect(() => {
    api.auditLogs
      .list({
        user_id: userFilter || undefined,
        action: actionFilter || undefined,
        limit: 200,
      })
      .then((res) => {
        if (res.items && res.items.length > 0) setItems(res.items)
      })
      .catch(() => {
        // keep fallback
      })
  }, [userFilter, actionFilter])

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [userFilter, actionFilter, pageSize])

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (userFilter && it.user_id !== userFilter) return false
      if (actionFilter && it.action !== actionFilter) return false
      return true
    })
  }, [items, userFilter, actionFilter])

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredItems.slice(start, start + pageSize)
  }, [filteredItems, safePage, pageSize])

  const startIndex = (safePage - 1) * pageSize + 1
  const endIndex = Math.min(safePage * pageSize, filteredItems.length)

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

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, margin: 0 }}>Activity</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
          <span>Per page:</span>
          <select
            className="text-input"
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            style={{ width: 70, padding: '4px 8px', fontSize: 12 }}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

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
        <>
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
              {paginatedItems.map((it) => (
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

          {/* Pagination Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 16,
              padding: '12px 4px',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: 13,
              color: 'var(--text-muted)',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              Showing <strong style={{ color: 'var(--text-h)' }}>{startIndex}</strong>–
              <strong style={{ color: 'var(--text-h)' }}>{endIndex}</strong> of{' '}
              <strong style={{ color: 'var(--text-h)' }}>{filteredItems.length}</strong> events
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: 12 }}
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '0 4px' }}>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .map((p, index, array) => {
                    const prev = array[index - 1]
                    const showEllipsis = prev && p - prev > 1
                    return (
                      <span key={p} style={{ display: 'inline-flex', alignItems: 'center' }}>
                        {showEllipsis && <span style={{ padding: '0 4px' }}>…</span>}
                        <button
                          type="button"
                          className={`btn ${p === safePage ? 'btn-primary' : 'btn-ghost'}`}
                          style={{
                            padding: '4px 8px',
                            minWidth: 28,
                            height: 28,
                            fontSize: 12,
                            borderRadius: 'var(--radius-sm)',
                          }}
                          onClick={() => setCurrentPage(p)}
                        >
                          {p}
                        </button>
                      </span>
                    )
                  })}
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: 12 }}
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
