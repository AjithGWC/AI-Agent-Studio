import { useState, type CSSProperties, type FormEvent } from 'react'
import { useApiKey } from '../context/ApiKeyContext'
import { api, ApiError } from '../api/client'
import {
  AgentsIcon,
  BrainIcon,
  SkillsIcon,
  VaultsIcon,
} from '../components/icons'

const FEATURES = [
  { icon: AgentsIcon, accent: 'accent', title: 'Agents', copy: 'Purpose-built assistants with their own instructions and model.' },
  { icon: SkillsIcon, accent: 'violet', title: 'Capabilities', copy: 'Reusable know-how any agent can draw on.' },
  { icon: VaultsIcon, accent: 'rose', title: 'Credentials', copy: 'Secrets and tokens kept locked away from prying eyes.' },
] as const

export function ConnectPage() {
  const { connect } = useApiKey()
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  
  // Login / Signup state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tenantName, setTenantName] = useState('')
  const [status, setStatus] = useState<'idle' | 'connecting' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault()
    setStatus('connecting')
    setError(null)

    try {
      if (authMode === 'login') {
        const res = await api.auth.login({ email: email.trim(), password })
        sessionStorage.setItem('agent-manager-auth', JSON.stringify(res))
        connect(res.token, true)
      } else if (authMode === 'signup') {
        const res = await api.auth.signup({
          tenant_name: tenantName.trim() || 'My Workspace',
          email: email.trim(),
          password,
        })
        sessionStorage.setItem('agent-manager-auth', JSON.stringify(res))
        connect(res.token, true)
      }
    } catch (err) {
      setStatus('error')
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Could not reach backend service. Please check your credentials and ensure the backend is running.')
      }
    }
  }

  if (status === 'connecting') {
    return (
      <div className="connect-loading">
        <div className="connect-loading-ring-wrap">
          <div className="connect-loading-pulse-ring" />
          <div className="connect-loading-pulse-ring ring-2" />
          <div className="connect-loading-ring">
            <span className="connect-loading-icon">
              <BrainIcon size="xxl" stroke="url(#connect-loading-gradient)" />
            </span>
          </div>
        </div>
        <h1 className="connect-loading-title">Setting up your workspace</h1>
        <p className="connect-loading-subtitle">Loading your agents, capabilities, and credentials…</p>
        <svg width="0" height="0" style={{ position: 'absolute' }}>
          <defs>
            <linearGradient id="connect-loading-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" style={{ stopColor: 'var(--accent)' }} />
              <stop offset="35%" style={{ stopColor: 'var(--violet)' }} />
              <stop offset="65%" style={{ stopColor: 'var(--blue)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--teal)' }} />
            </linearGradient>
          </defs>
        </svg>
      </div>
    )
  }

  return (
    <div className="connect-page">
      <div className="connect-grid-overlay" />

      <section className="connect-showcase">
        <div className="connect-orb connect-orb-1" />
        <div className="connect-orb connect-orb-2" />
        <div className="connect-orb connect-orb-3" />

        <div className="connect-brand connect-fade-in">
          <img src="/gwc-logo.png" alt="" className="sidebar-mark" />
          <span>Agent Studio</span>
        </div>

        <h1 className="connect-headline connect-fade-in" style={{ animationDelay: '0.08s' }}>
          Build without
          <br />
          code.
        </h1>

        <ul className="connect-feature-list">
          {FEATURES.map(({ icon: Icon, accent, title, copy }, i) => (
            <li key={title} className="connect-fade-in" style={{ animationDelay: `${0.16 + i * 0.08}s` }}>
              <span
                className="icon-chip connect-feature-icon"
                style={{ '--icon-accent': `var(--${accent})` } as CSSProperties}
              >
                <Icon />
              </span>
              <div>
                <div className="connect-feature-title">{title}</div>
                <div className="connect-feature-copy">{copy}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="connect-form-side">
        <div className="connect-card connect-fade-in" style={{ animationDelay: '0.2s' }}>
          {/* Auth Tab Switcher */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 20, background: 'var(--surface)', padding: 4, borderRadius: 'var(--radius-sm)' }}>
            <button
              type="button"
              className={`btn ${authMode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, fontSize: 13, padding: '8px 12px' }}
              onClick={() => { setAuthMode('login'); setError(null) }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`btn ${authMode === 'signup' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, fontSize: 13, padding: '8px 12px' }}
              onClick={() => { setAuthMode('signup'); setError(null) }}
            >
              Create Workspace
            </button>
          </div>

          {authMode === 'login' && (
            <form onSubmit={handleAuthSubmit}>
              <h2>Welcome back</h2>
              <p className="connect-subtitle">Sign in to build and manage your team's agents.</p>

              <div className="form-group">
                <label className="field-label">Email</label>
                <input
                  type="email"
                  className="text-input"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="field-label">Password</label>
                <input
                  type="password"
                  className="text-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {status === 'error' && error && <p className="field-error">{error}</p>}

              <div className="connect-buttons-stack" style={{ marginTop: 22 }}>
                <button type="submit" className="btn btn-primary btn-block" disabled={!email || !password}>
                  Sign in
                </button>
              </div>
            </form>
          )}

          {authMode === 'signup' && (
            <form onSubmit={handleAuthSubmit}>
              <h2>Create your workspace</h2>
              <p className="connect-subtitle">Set up a new workspace for your team as its first admin.</p>

              <div className="form-group">
                <label className="field-label">Workspace Name</label>
                <input
                  type="text"
                  className="text-input"
                  placeholder="e.g. Acme AI Labs"
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-group">
                <label className="field-label">Email</label>
                <input
                  type="email"
                  className="text-input"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="field-label">Password</label>
                <input
                  type="password"
                  className="text-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {status === 'error' && error && <p className="field-error">{error}</p>}

              <div className="connect-buttons-stack" style={{ marginTop: 22 }}>
                <button type="submit" className="btn btn-primary btn-block" disabled={!tenantName || !email || !password}>
                  Create workspace
                </button>
              </div>
            </form>
          )}

          <p className="connect-helper">Multi-tenant workspace with role-based access control.</p>
        </div>
      </section>
    </div>
  )
}
