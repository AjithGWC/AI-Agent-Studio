import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'

interface EnvironmentModalProps {
  title: string
  submitLabel: string
  onClose: () => void
  onSubmit: (input: { name: string; description?: string }) => void
}

export function EnvironmentModal({ title, submitLabel, onClose, onSubmit }: EnvironmentModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Environment name is required')
      return
    }
    onSubmit({ name: name.trim(), description: description.trim() || undefined })
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-form">
        <label className="field-label" htmlFor="env-name">
          Name
        </label>
        <input
          id="env-name"
          className="text-input"
          placeholder="e.g. Production"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          autoFocus
        />
        {error && <p className="field-error">{error}</p>}

        <label className="field-label" htmlFor="env-description">
          Description
        </label>
        <textarea
          id="env-description"
          className="text-input"
          rows={3}
          placeholder="What is this environment for?"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  )
}
