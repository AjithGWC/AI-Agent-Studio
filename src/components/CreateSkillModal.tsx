import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'

interface CreateSkillModalProps {
  onClose: () => void
  onCreate: (input: { display_title: string; content: string }) => void
}

export function CreateSkillModal({ onClose, onCreate }: CreateSkillModalProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) {
      setError('Capability title is required')
      return
    }
    if (!content.trim()) {
      setError('Capability content is required')
      return
    }
    onCreate({ display_title: title.trim(), content })
  }

  return (
    <Modal title="Create capability" onClose={onClose}>
      <form onSubmit={handleSubmit} className="modal-form">
        <label className="field-label" htmlFor="skill-title">
          Title
        </label>
        <input
          id="skill-title"
          className="text-input"
          placeholder="e.g. Refund Policy Lookup"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (error) setError(null)
          }}
          autoFocus
        />
        {error && <p className="field-error">{error}</p>}

        <label className="field-label" htmlFor="skill-content">
          Capability content (SKILL.md)
        </label>
        <textarea
          id="skill-content"
          className="text-input mono"
          rows={8}
          placeholder={'---\nname: refund-policy-lookup\ndescription: ...\n---\n\nInstructions the agent should follow...'}
          value={content}
          onChange={(event) => setContent(event.target.value)}
        />

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Create capability
          </button>
        </div>
      </form>
    </Modal>
  )
}
