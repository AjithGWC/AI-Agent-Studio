import { useEffect, useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { api, ApiError } from '../api/client'
import { PaperclipIcon, SendIcon, SparkleIcon } from './icons'
import { AttachFileMenu } from './AttachFileMenu'

interface CreateSkillModalProps {
  onClose: () => void
  onCreate: (input: { display_title: string; content: string }) => void
}

export function CreateSkillModal({ onClose, onCreate }: CreateSkillModalProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Copilot draft state
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [copilotInput, setCopilotInput] = useState('')
  const [copilotPendingUploads, setCopilotPendingUploads] = useState<string[]>([])
  const [copilotDrafting, setCopilotDrafting] = useState(false)
  const [copilotMessage, setCopilotMessage] = useState<string | null>(null)
  const [copilotError, setCopilotError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api.copilot
      .createSession()
      .then((sess) => {
        if (active) setSessionId(sess.id)
      })
      .catch(() => {
        // Copilot optional
      })
    return () => {
      active = false
    }
  }, [])

  async function handleCopilotDraft(e: FormEvent) {
    e.preventDefault()
    const prefix = copilotPendingUploads.map((name) => `Uploaded: ${name}`).join('\n')
    const body = copilotInput.trim()
    const outgoing = prefix && body ? `${prefix}\n${body}` : prefix || body
    if (!outgoing || !sessionId || copilotDrafting) return

    setCopilotDrafting(true)
    setCopilotError(null)
    setCopilotMessage(null)
    setCopilotInput('')
    setCopilotPendingUploads([])

    try {
      const fullPrompt = `Draft a skill/capability for: ${outgoing}. Provide a clear YAML frontmatter with name and description, followed by concise instructions.`
      await api.copilot.sendMessage(sessionId, { text: fullPrompt })
      
      // Poll for response
      for (let attempt = 0; attempt < 8; attempt++) {
        await new Promise((r) => setTimeout(r, 1200))
        const res = await api.copilot.events(sessionId)
        const last = res.events[res.events.length - 1]
        if (last && last.role === 'assistant' && last.text) {
          // If response looks like a skill draft
          if (!title) {
            const guessedTitle = outgoing.slice(0, 30).replace(/[^a-zA-Z0-9 ]/g, '')
            setTitle(guessedTitle || 'New Capability')
          }
          setContent(last.text)
          setCopilotMessage('Draft generated! Review and customize it below.')
          break
        }
      }
    } catch (err) {
      setCopilotError(err instanceof ApiError ? err.message : 'Failed to generate draft with Copilot.')
    } finally {
      setCopilotDrafting(false)
    }
  }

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
      {/* Copilot Assistant Drafting Box */}
      <div
        className="panel"
        style={{
          background: 'var(--surface-raised)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: 12,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, fontSize: 12.5, fontWeight: 600 }}>
          <SparkleIcon size="xs" />
          <span>Draft with Copilot</span>
        </div>
        
        {copilotMessage && (
          <p className="ok" style={{ color: 'var(--positive)', fontSize: 12, marginBottom: 8 }}>
            {copilotMessage}
          </p>
        )}
        {copilotError && (
          <p className="error" style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 8 }}>
            {copilotError}
          </p>
        )}

        {copilotPendingUploads.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {copilotPendingUploads.map((name, i) => (
              <span
                key={`${name}-${i}`}
                className="badge badge-accent"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '2px 8px' }}
              >
                <PaperclipIcon size="xs" />
                <span>{name}</span>
              </span>
            ))}
          </div>
        )}

        <form onSubmit={handleCopilotDraft} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {sessionId && (
            <AttachFileMenu
              scope="copilot"
              resolveSessionId={async () => sessionId}
              onAttached={(_res, filename) => setCopilotPendingUploads((prev) => [...prev, filename])}
              disabled={copilotDrafting}
            />
          )}
          <input
            className="text-input"
            style={{ flex: 1, fontSize: 12.5, padding: '6px 10px' }}
            placeholder="e.g. 'Guidelines for parsing receipts or PDF playbooks'…"
            value={copilotInput}
            onChange={(e) => setCopilotInput(e.target.value)}
            disabled={copilotDrafting}
          />
          <button
            type="submit"
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '6px 10px' }}
            disabled={copilotDrafting || (!copilotInput.trim() && copilotPendingUploads.length === 0)}
          >
            <SendIcon size="xs" />
            <span>{copilotDrafting ? 'Drafting…' : 'Draft'}</span>
          </button>
        </form>
      </div>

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
          rows={9}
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
