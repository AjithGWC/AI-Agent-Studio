import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'

interface AddSecretModalProps {
  vaultName: string
  onClose: () => void
  onSubmit: (input: { name: string; value: string }) => Promise<void>
}

export function AddSecretModal({ vaultName, onClose, onSubmit }: AddSecretModalProps) {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Secret name is required')
      return
    }
    if (!value.trim()) {
      setError('Secret value is required')
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ name: name.trim(), value })
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal title={`Add secret to ${vaultName}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-form">
        <label className="field-label" htmlFor="secret-name">
          Name
        </label>
        <input
          id="secret-name"
          className="text-input mono"
          placeholder="e.g. STRIPE_API_KEY"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          autoFocus
        />
        {error && <p className="field-error">{error}</p>}

        <label className="field-label" htmlFor="secret-value">
          Value
        </label>
        <input
          id="secret-value"
          type="password"
          className="text-input mono"
          placeholder="Enter secret value"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoComplete="off"
        />

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add secret'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
