import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'

const MODEL_OPTIONS = ['claude-opus-4-5', 'claude-sonnet-4-5', 'claude-haiku-4-5']

interface CreateAgentModalProps {
  onClose: () => void
  onCreate: (input: { name: string; description: string; model: string }) => void
}

export function CreateAgentModal({ onClose, onCreate }: CreateAgentModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [model, setModel] = useState(MODEL_OPTIONS[0])
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Agent name is required')
      return
    }
    if (!model.trim()) {
      setError('Model is required')
      return
    }
    onCreate({ name: name.trim(), description: description.trim(), model: model.trim() })
  }

  return (
    <Modal title="Create agent" onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-form">
        <label className="field-label" htmlFor="agent-name">
          Name
        </label>
        <input
          id="agent-name"
          className="text-input"
          placeholder="e.g. Support Assistant"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          autoFocus
        />
        {error && <p className="field-error">{error}</p>}

        <label className="field-label" htmlFor="agent-description">
          Description
        </label>
        <textarea
          id="agent-description"
          className="text-input"
          placeholder="What does this agent do?"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <label className="field-label" htmlFor="agent-model">
          Model
        </label>
        <input
          id="agent-model"
          className="text-input mono"
          list="agent-model-options"
          placeholder="e.g. claude-sonnet-4-5"
          value={model}
          onChange={(event) => setModel(event.target.value)}
        />
        <datalist id="agent-model-options">
          {MODEL_OPTIONS.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Create agent
          </button>
        </div>
      </form>
    </Modal>
  )
}
