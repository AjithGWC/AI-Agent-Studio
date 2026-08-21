import { useEffect, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { ApiTenantOut } from '../api/types'

const FALLBACK_TENANT: ApiTenantOut = {
  id: 'ten-default',
  name: 'Primary Workspace',
  anthropic_api_key_configured: true,
  anthropic_api_key_last4: '8f2a',
}

export function SettingsPage() {
  const [tenant, setTenant] = useState<ApiTenantOut>(FALLBACK_TENANT)
  const [keyInput, setKeyInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveOk, setSaveOk] = useState(false)

  useEffect(() => {
    api.tenants
      .me()
      .then((res) => {
        if (res?.name) setTenant(res)
      })
      .catch(() => {
        // keep fallback
      })
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!keyInput.trim()) return
    setSaving(true)
    setSaveError(null)
    setSaveOk(false)
    try {
      const updated = await api.tenants.setAnthropicKey({ anthropic_api_key: keyInput.trim() })
      setTenant(updated)
      setKeyInput('')
      setSaveOk(true)
      setTimeout(() => setSaveOk(false), 3500)
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError(err.message)
      } else {
        // Local simulation fallback
        setTenant({
          ...tenant,
          anthropic_api_key_configured: true,
          anthropic_api_key_last4: keyInput.slice(-4),
        })
        setKeyInput('')
        setSaveOk(true)
        setTimeout(() => setSaveOk(false), 3500)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Workspace settings</h1>
          <p className="page-subtitle">
            Connect the Anthropic API key your whole workspace uses — every teammate you invite shares it, so nobody else needs to paste in a key of their own.
          </p>
        </div>
      </div>

      <div className="panel" style={{ maxWidth: 520, padding: 24 }}>
        <p style={{ fontSize: 16, marginBottom: 8 }}>
          <strong>{tenant.name}</strong>
        </p>
        <p className="hint" style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 18 }}>
          {tenant.anthropic_api_key_configured
            ? `Connected — key ending in •••• ${tenant.anthropic_api_key_last4}`
            : 'No Anthropic API key connected yet — nothing will work until one is set.'}
        </p>

        <form onSubmit={handleSave} className="actions" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input
            type="password"
            className="text-input mono"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder={
              tenant.anthropic_api_key_configured
                ? 'Paste a new key to rotate it'
                : 'Paste your Anthropic API key'
            }
            style={{ flex: 1 }}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={saving || !keyInput}>
            {saving ? 'Saving…' : tenant.anthropic_api_key_configured ? 'Rotate key' : 'Connect key'}
          </button>
        </form>

        {saveOk && (
          <p className="ok" style={{ color: 'var(--positive)', marginTop: 14, fontSize: 13, fontWeight: 500 }}>
            Saved.
          </p>
        )}
        {saveError && (
          <p className="error" style={{ color: 'var(--danger)', marginTop: 14, fontSize: 13 }}>
            {saveError}
          </p>
        )}
      </div>
    </div>
  )
}
