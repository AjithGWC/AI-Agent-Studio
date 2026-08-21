import { useState } from 'react'

interface UserItem {
  id: string
  email: string
  role: 'admin' | 'user'
  is_active: boolean
  last_login_at: string | null
}

const INITIAL_USERS: UserItem[] = [
  {
    id: 'usr-1',
    email: 'alex@agentstudio.io',
    role: 'admin',
    is_active: true,
    last_login_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: 'usr-2',
    email: 'sarah.chen@agentstudio.io',
    role: 'admin',
    is_active: true,
    last_login_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: 'usr-3',
    email: 'marcus.v@agentstudio.io',
    role: 'user',
    is_active: true,
    last_login_at: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
  },
  {
    id: 'usr-4',
    email: 'elena.r@enterprise.org',
    role: 'user',
    is_active: false,
    last_login_at: null,
  },
]

export function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>(INITIAL_USERS)
  const [currentUser] = useState<UserItem>(INITIAL_USERS[0])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'admin' | 'user'>('user')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveOk, setSaveOk] = useState<string | null>(null)

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!email || !password) return
    setCreating(true)
    setError(null)
    setTimeout(() => {
      const newUser: UserItem = {
        id: `usr-${Date.now()}`,
        email: email.trim(),
        role,
        is_active: true,
        last_login_at: null,
      }
      setUsers((prev) => [...prev, newUser])
      setEmail('')
      setPassword('')
      setRole('user')
      setCreating(false)
      setSaveOk(`User ${newUser.email} added successfully.`)
      setTimeout(() => setSaveOk(null), 3000)
    }, 300)
  }

  function handleToggleRole(u: UserItem) {
    setUsers((prev) =>
      prev.map((item) => (item.id === u.id ? { ...item, role: item.role === 'admin' ? 'user' : 'admin' } : item))
    )
  }

  function handleToggleActive(u: UserItem) {
    setUsers((prev) =>
      prev.map((item) => (item.id === u.id ? { ...item, is_active: !item.is_active } : item))
    )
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

      {error && <p className="error">{error}</p>}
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
                {u.id !== currentUser.id && (
                  <div className="button-row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => handleToggleRole(u)}
                    >
                      Make {u.role === 'admin' ? 'user' : 'admin'}
                    </button>
                    <button
                      type="button"
                      className={`link-btn ${u.is_active ? 'danger' : ''}`}
                      onClick={() => handleToggleActive(u)}
                    >
                      {u.is_active ? 'Disable' : 'Re-enable'}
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
