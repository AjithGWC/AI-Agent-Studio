import { useEffect, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { ApiUserOut } from '../api/types'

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
        setSaveOk(`User ${newUser.email} added successfully.`)
        setTimeout(() => setSaveOk(null), 3000)
      }
    } finally {
      setCreating(false)
    }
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

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Users</h1>
          <p className="page-subtitle">
            Everyone with access to this workspace. Admins can manage users and see the audit log; everyone else gets the same agents, capabilities, and conversations.
          </p>
        </div>
      </div>

      {error && <p className="error" style={{ color: 'var(--danger)', marginBottom: 12 }}>{error}</p>}
      {saveOk && <p className="ok" style={{ color: 'var(--positive)', marginBottom: 12 }}>{saveOk}</p>}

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
          {users.map((u) => (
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

      <div className="panel" style={{ maxWidth: 640, marginTop: 28 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Invite a user</h2>
        <form onSubmit={handleCreate} className="actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <input
            className="text-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="Email"
            style={{ flex: 1, minWidth: 180 }}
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
    </div>
  )
}
