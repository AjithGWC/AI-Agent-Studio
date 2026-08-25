import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'

interface CreateVaultModalProps {
  onClose: () => void
  onCreate: (input: { name: string }) => Promise<void>
}

export function CreateVaultModal({ onClose, onCreate }: CreateVaultModalProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Credential store name is required')
      return
    }
    setSubmitting(true)
    try {
      await onCreate({ name: name.trim() })
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal title="Create credential store" onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-form">
        <label className="field-label" htmlFor="vault-name">
          Name
        </label>
        <input
          id="vault-name"
          className="text-input"
          placeholder="e.g. Production Secrets"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          autoFocus
        />
        {error && <p className="field-error">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create credential store'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
