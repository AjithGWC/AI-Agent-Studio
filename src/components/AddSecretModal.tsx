import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'

interface AddSecretModalProps {
  vaultName: string
  onClose: () => void
  onSubmit: (input: { name: string; value: string }) => void
}

export function AddSecretModal({ vaultName, onClose, onSubmit }: AddSecretModalProps) {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Secret name is required')
      return
    }
    if (!value.trim()) {
      setError('Secret value is required')
      return
    }
    onSubmit({ name: name.trim(), value })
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
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Add secret
          </button>
        </div>
      </form>
    </Modal>
  )
}
