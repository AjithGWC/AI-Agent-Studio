import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'

interface CreateVaultModalProps {
  onClose: () => void
  onCreate: (input: { name: string }) => void
}

export function CreateVaultModal({ onClose, onCreate }: CreateVaultModalProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Credential store name is required')
      return
    }
    onCreate({ name: name.trim() })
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
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Create credential store
          </button>
        </div>
      </form>
    </Modal>
  )
}
