import { useState, type CSSProperties, type FormEvent } from 'react'
import { useApiKey } from '../context/ApiKeyContext'
import {
  AgentsIcon,
  BrainIcon,
  EyeIcon,
  EyeOffIcon,
  SkillsIcon,
  SparkleIcon,
  VaultsIcon,
} from '../components/icons'

const FEATURES = [
  { icon: AgentsIcon, accent: 'accent', title: 'Agents', copy: 'Purpose-built assistants with their own instructions and model.' },
  { icon: SkillsIcon, accent: 'violet', title: 'Capabilities', copy: 'Reusable know-how any agent can draw on.' },
  { icon: VaultsIcon, accent: 'rose', title: 'Credentials', copy: 'Secrets and tokens kept locked away from prying eyes.' },
] as const

const CONNECT_DELAY_MS = 1000

export function ConnectPage() {
  const { connect } = useApiKey()
  const [key, setKey] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [status, setStatus] = useState<'idle' | 'connecting' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  function performConnect(keyToUse: string) {
    setStatus('connecting')
    setError(null)

    window.setTimeout(() => {
      try {
        connect(keyToUse, remember)
      } catch {
        setError('Unable to connect')
        setStatus('error')
      }
    }, CONNECT_DELAY_MS)
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = key.trim()

    if (!trimmed) {
      setError('API key is required')
      setStatus('error')
      return
    }

    if (trimmed.length < 8) {
      setError('Invalid API key')
      setStatus('error')
      return
    }

    performConnect(trimmed)
  }

  function handleQuickDemo() {
    setKey('sk-agent-demo-key-1234')
    performConnect('sk-agent-demo-key-1234')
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
        <form className="connect-card connect-fade-in" style={{ animationDelay: '0.2s' }} onSubmit={handleSubmit}>
          <h2>Connect your workspace</h2>
          <p className="connect-subtitle">Add your API key to unlock agent management features.</p>

          <div className="form-group">
            <label className="field-label" htmlFor="api-key">
              API key
            </label>
            <div className="input-with-action">
              <input
                id="api-key"
                type={showPassword ? 'text' : 'password'}
                className={`text-input${status === 'error' ? ' input-error' : ''}`}
                placeholder="Enter your API key"
                value={key}
                onChange={(event) => {
                  setKey(event.target.value)
                  if (status === 'error') setStatus('idle')
                }}
                autoComplete="off"
                autoFocus
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPassword((p) => !p)}
                title={showPassword ? 'Hide key' : 'Show key'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOffIcon size="sm" /> : <EyeIcon size="sm" />}
              </button>
            </div>
            {status === 'error' && error && <p className="field-error">{error}</p>}
          </div>

          <label className="remember-row">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            <span>Remember this key on this device</span>
          </label>

          <div className="connect-buttons-stack">
            <button type="submit" className="btn btn-primary btn-block">
              Connect
            </button>

            <button type="button" className="btn btn-secondary btn-block" onClick={handleQuickDemo}>
              <SparkleIcon size="xs" />
              <span>Explore Demo Workspace</span>
            </button>
          </div>

          <p className="connect-helper">Your key is stored locally and never shared.</p>
        </form>
      </section>
    </div>
  )
}
