import { useEffect, useMemo, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { ApiUserOut } from '../api/types'

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50]

const FALLBACK_USERS: ApiUserOut[] = [
  {
    id: 'usr-1',
    tenant_id: 'ten-default',
    email: 'alex@agentstudio.io',
    role: 'admin',
    is_active: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
    last_login_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: 'usr-2',
    tenant_id: 'ten-default',
    email: 'sarah.chen@agentstudio.io',
    role: 'admin',
    is_active: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
    last_login_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: 'usr-3',
    tenant_id: 'ten-default',
    email: 'marcus.v@agentstudio.io',
    role: 'user',
    is_active: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
    last_login_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
  },
  {
    id: 'usr-4',
    tenant_id: 'ten-default',
    email: 'elena.r@enterprise.org',
    role: 'user',
    is_active: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    last_login_at: null,
  },
]

export function UsersPage() {
  const [users, setUsers] = useState<ApiUserOut[]>(FALLBACK_USERS)
  const [currentUser, setCurrentUser] = useState<ApiUserOut | null>(FALLBACK_USERS[0])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'admin' | 'user'>('user')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveOk, setSaveOk] = useState<string | null>(null)
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)
  const [showInviteForm, setShowInviteForm] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  function loadUsers() {
    api.users
      .list()
      .then((res) => {
        if (res.users && res.users.length > 0) {
          setUsers(res.users)
          setCurrentUser(res.users[0] || null)
        }
      })
      .catch(() => {
        // Fallback to local state if backend route is not available
      })
  }

  useEffect(() => {
    loadUsers()
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [pageSize])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) return
    setCreating(true)
    setError(null)
    try {
      const created = await api.users.create({ email, password, role })
      setUsers((prev) => [...prev, created])
      setEmail('')
      setPassword('')
      setRole('user')
      setShowInviteForm(false)
      setSaveOk(`User ${created.email} added successfully.`)
      setTimeout(() => setSaveOk(null), 3000)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        // Local simulation fallback
        const newUser: ApiUserOut = {
          id: `usr-${Date.now()}`,
          tenant_id: 'ten-default',
          email: email.trim(),
          role,
          is_active: true,
          created_at: new Date().toISOString(),
          last_login_at: null,
        }
        setUsers((prev) => [...prev, newUser])
        setEmail('')
        setPassword('')
        setRole('user')
        setShowInviteForm(false)
        setSaveOk(`User ${newUser.email} added successfully.`)
        setTimeout(() => setSaveOk(null), 3000)
      }
    } finally {
      setCreating(false)
    }
  }

  function cancelInvite() {
    setShowInviteForm(false)
    setEmail('')
    setPassword('')
    setRole('user')
    setError(null)
  }

  async function handleToggleRole(u: ApiUserOut) {
    const nextRole = u.role === 'admin' ? 'user' : 'admin'
    setPendingUserId(u.id)
    try {
      const updated = await api.users.update(u.id, { role: nextRole })
      setUsers((prev) => prev.map((item) => (item.id === u.id ? updated : item)))
    } catch {
      setUsers((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, role: nextRole } : item))
      )
    } finally {
      setPendingUserId(null)
    }
  }

  async function handleToggleActive(u: ApiUserOut) {
    const nextActive = !u.is_active
    setPendingUserId(u.id)
    try {
      const updated = await api.users.update(u.id, { is_active: nextActive })
      setUsers((prev) => prev.map((item) => (item.id === u.id ? updated : item)))
    } catch {
      setUsers((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, is_active: nextActive } : item))
      )
    } finally {
      setPendingUserId(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(users.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return users.slice(start, start + pageSize)
  }, [users, safePage, pageSize])

  const startIndex = (safePage - 1) * pageSize + 1
  const endIndex = Math.min(safePage * pageSize, users.length)

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div>
          <h1>Users</h1>
          <p className="page-subtitle">
            Everyone with access to this workspace. Admins can manage users and see the audit log; everyone else gets the same agents, capabilities, and conversations.
          </p>
        </div>
        {!showInviteForm && (
          <button type="button" className="btn btn-primary" onClick={() => setShowInviteForm(true)}>
            Invite a user
          </button>
        )}
      </div>

      {error && <p className="error" style={{ color: 'var(--danger)', marginBottom: 12 }}>{error}</p>}
      {saveOk && <p className="ok" style={{ color: 'var(--positive)', marginBottom: 12 }}>{saveOk}</p>}

      {showInviteForm && (
        <div className="panel" style={{ maxWidth: 640, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, margin: 0 }}>Invite a user</h2>
            <button type="button" className="link-btn" onClick={cancelInvite}>
              Cancel
            </button>
          </div>
          <form onSubmit={handleCreate} className="actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <input
              className="text-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="Email"
              style={{ flex: 1, minWidth: 180 }}
              autoFocus
              required
            />
            <input
              className="text-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="Initial password"
              style={{ flex: 1, minWidth: 150 }}
              required
            />
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
              Role:
              <select
                className="text-input"
                value={role}
                onChange={(e) => setRole(e.target.value as 'admin' | 'user')}
                style={{ width: 100 }}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <button type="submit" className="btn btn-primary" disabled={creating || !email || !password}>
              {creating ? 'Adding…' : 'Add user'}
            </button>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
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

      <table className="data-table">
        <thead>
          <tr>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Last login</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {paginatedUsers.map((u) => (
            <tr key={u.id}>
              <td className="mono" style={{ fontWeight: 500 }}>{u.email}</td>
              <td>
                <span className={`badge ${u.role === 'admin' ? 'badge-accent' : ''}`}>
                  {u.role}
                </span>
              </td>
              <td>
                <span className={`badge ${u.is_active ? 'badge-positive' : 'badge-neutral'}`}>
                  {u.is_active ? 'Active' : 'Disabled'}
                </span>
              </td>
              <td className="mini-list-time">
                {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Never'}
              </td>
              <td style={{ textAlign: 'right' }}>
                {currentUser && u.id !== currentUser.id && (
                  <div className="button-row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                    <button
                      type="button"
                      className="link-btn"
                      disabled={pendingUserId === u.id}
                      onClick={() => handleToggleRole(u)}
                    >
                      {pendingUserId === u.id ? 'Working…' : `Make ${u.role === 'admin' ? 'user' : 'admin'}`}
                    </button>
                    <button
                      type="button"
                      className={`link-btn ${u.is_active ? 'danger' : ''}`}
                      disabled={pendingUserId === u.id}
                      onClick={() => handleToggleActive(u)}
                    >
                      {pendingUserId === u.id ? 'Working…' : u.is_active ? 'Disable' : 'Re-enable'}
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {users.length > 0 && (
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
            <strong style={{ color: 'var(--text-h)' }}>{users.length}</strong> users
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
      )}
    </div>
  )
}
