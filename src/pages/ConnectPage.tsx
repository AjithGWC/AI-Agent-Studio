import { useState, type FormEvent } from 'react'
import { useApiKey } from '../context/ApiKeyContext'

const FEATURES = [
  ['01', 'Agents', 'Purpose-built assistants with their own instructions and model.'],
  ['02', 'Capabilities', 'Reusable know-how any agent can draw on.'],
  ['03', 'Credentials', 'Secrets and tokens kept locked away from prying eyes.'],
] as const

export function ConnectPage() {
  const { connect } = useApiKey()
  const [key, setKey] = useState('')
  const [remember, setRemember] = useState(true)
  const [status, setStatus] = useState<'idle' | 'connecting' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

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

    setStatus('connecting')
    setError(null)

    window.setTimeout(() => {
      try {
        connect(trimmed, remember)
      } catch {
        setError('Unable to connect')
        setStatus('error')
      }
    }, 400)
  }

  return (
    <div className="connect-page">
      <section className="connect-showcase">
        <div className="connect-brand">
          <img src="/gwc-logo.png" alt="" className="sidebar-mark" />
          <span>Agent Studio</span>
        </div>

        <h1 className="connect-headline">
          Build without
          <br />
          code.
        </h1>

        <ul className="connect-feature-list">
          {FEATURES.map(([index, title, copy]) => (
            <li key={index}>
              <span className="connect-feature-index">{index}</span>
              <div>
                <div className="connect-feature-title">{title}</div>
                <div className="connect-feature-copy">{copy}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="connect-form-side">
        <form className="connect-card" onSubmit={handleSubmit}>
          <h2>Connect your workspace</h2>
          <p className="connect-subtitle">Add your API key to unlock agent management features.</p>

          <label className="field-label" htmlFor="api-key">
            API key
          </label>
          <input
            id="api-key"
            type="password"
            className={`text-input${status === 'error' ? ' input-error' : ''}`}
            placeholder="Enter your API key"
            value={key}
            onChange={(event) => {
              setKey(event.target.value)
              if (status === 'error') setStatus('idle')
            }}
            autoComplete="off"
          />
          {status === 'error' && error && <p className="field-error">{error}</p>}

          <label className="remember-row">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            Remember this key on this device
          </label>

          <button type="submit" className="btn btn-primary btn-block" disabled={status === 'connecting'}>
            {status === 'connecting' ? 'Connecting…' : 'Connect'}
          </button>

          <p className="connect-helper">Your key is stored locally and never shared.</p>
        </form>
      </section>
    </div>
  )
}
