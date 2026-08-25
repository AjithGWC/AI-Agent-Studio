import { useEffect, useState } from 'react'
import type { Skill, SkillFile, SkillVersion } from '../types'
import { api, ApiError } from '../api/client'
import { useSkillDraft } from '../hooks/useSkillDraft'
import { useModalOpenSignal } from '../context/ModalVisibilityContext'
import { SkillFileEditor } from './SkillFileEditor'
import { CopilotChatPanel } from './CopilotChatPanel'

interface SkillEditorOverlayProps {
  mode: 'create' | 'edit'
  skill: Skill | null
  // Pre-seeds create mode with already-drafted content (e.g. from a copilot
  // draft card) instead of fetching the blank template.
  initialDraft?: { display_title: string; files: { path: string; content: string }[] }
  onClose: () => void
  // Only needed in create mode — omit when opening an existing skill for edit.
  onCreate?: (input: { display_title: string | null; files: { path: string; content: string }[] }) => Promise<Skill | void>
  onVersionSaved: (skillId: string, version: string) => void
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function SkillEditorOverlay({ mode, skill, initialDraft, onClose, onCreate, onVersionSaved }: SkillEditorOverlayProps) {
  useModalOpenSignal(true)
  const [displayTitle, setDisplayTitle] = useState(initialDraft?.display_title ?? '')
  const [versions, setVersions] = useState<SkillVersion[] | null>(null)
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null)
  const [baseFiles, setBaseFiles] = useState<SkillFile[] | null>(null)
  const [modifying, setModifying] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveOk, setSaveOk] = useState(false)
  const [hasChatActivity, setHasChatActivity] = useState(false)
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)

  const draft = useSkillDraft(baseFiles)

  // Load the starting file bundle: a fresh template when creating, or the
  // existing capability's version list (and its latest version) when editing.
  useEffect(() => {
    setLoadError(null)
    setBaseFiles(null)
    draft.reset()
    setModifying(false)

    if (mode === 'create') {
      if (initialDraft) {
        const files: SkillFile[] = initialDraft.files.map((f) => ({ path: f.path, is_binary: false, size: f.content.length, content: f.content }))
        setDisplayTitle(initialDraft.display_title)
        setBaseFiles(files)
        draft.setSelectedPath(files[0]?.path ?? null)
        return
      }
      api.skills
        .template()
        .then((res) => {
          const files: SkillFile[] = res.files.map((f) => ({ path: f.path, is_binary: false, size: f.content.length, content: f.content }))
          setBaseFiles(files)
          draft.setSelectedPath(files[0]?.path ?? null)
        })
        .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Failed to load capability template.'))
      return
    }

    if (!skill) return
    api.skills
      .versions(skill.id)
      .then((res) => {
        const mapped: SkillVersion[] = res.versions.map((v) => ({
          version: v.version,
          name: v.name,
          description: v.description ?? null,
          directory: v.directory,
          created_at: v.created_at,
        }))
        setVersions(mapped)
        setSelectedVersion(skill.latestVersion ?? mapped[0]?.version ?? null)
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Failed to load capability versions.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, skill?.id])

  // Load files for whichever version is selected.
  useEffect(() => {
    if (mode === 'create' || !skill || !selectedVersion) return
    api.skills
      .versionFiles(skill.id, selectedVersion)
      .then((res) => {
        const files: SkillFile[] = res.files.map((f) => ({ path: f.path, is_binary: f.is_binary, size: f.size, content: f.content ?? null }))
        setBaseFiles(files)
        draft.setSelectedPath(files[0]?.path ?? null)
        draft.reset()
        setModifying(false)
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Failed to load capability files.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, skill?.id, selectedVersion])

  const isLatest = mode === 'create' || selectedVersion === skill?.latestVersion

  // Anything that would be silently lost by closing right now: an edited or
  // added file, a deleted file, a typed display title (create mode), or a
  // copilot conversation that hasn't been carried into a save yet.
  const hasUnsavedWork =
    Object.keys(draft.edits).length > 0 ||
    draft.deletes.size > 0 ||
    (mode === 'create' && displayTitle.trim() !== '') ||
    hasChatActivity

  function requestClose() {
    if (hasUnsavedWork) {
      setShowCloseConfirm(true)
    } else {
      onClose()
    }
  }

  async function handleCreateClick() {
    if (!onCreate) return
    setSaving(true)
    setSaveError(null)
    const created = await onCreate({ display_title: displayTitle || null, files: draft.buildFinalFiles() })
    setSaving(false)
    if (created) onClose()
  }

  async function handleSaveExisting() {
    if (!skill || !selectedVersion) return
    setSaving(true)
    setSaveError(null)
    setSaveOk(false)
    try {
      const result = await api.skills.saveFiles(skill.id, {
        base_version: selectedVersion,
        edits: Object.entries(draft.edits).map(([path, content]) => ({ path, content })),
        deletes: Array.from(draft.deletes),
      })
      onVersionSaved(skill.id, result.version.version)
      setSaveOk(true)
      setModifying(false)
      setHasChatActivity(false)
      const v = await api.skills.versions(skill.id)
      setVersions(
        v.versions.map((ver) => ({ version: ver.version, name: ver.name, description: ver.description ?? null, directory: ver.directory, created_at: ver.created_at })),
      )
      setSelectedVersion(result.version.version)
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Failed to save.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancelModify() {
    draft.reset()
    setModifying(false)
    setHasChatActivity(false)
  }

  // The copilot's draft tool for this page is either `propose_skill` (a
  // brand-new capability — single skill_md_content) or `propose_skill_edit`
  // (an existing one — a files[] array). Handle both shapes regardless of
  // mode, since the copilot occasionally calls the "wrong" one.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleDraftInput(input: any) {
    const topDir = draft.topLevelDir
    const prefixed = (p: string) => (topDir ? `${topDir}/${p.replace(/^\/+/, '')}` : p.replace(/^\/+/, ''))

    if (Array.isArray(input.files)) {
      input.files.forEach((f: { path: string; content: string }) => draft.updateContent(prefixed(f.path), f.content))
      if (input.files[0]) draft.setSelectedPath(prefixed(input.files[0].path))
    } else if (input.skill_md_content != null) {
      const skillMdPath = baseFiles?.find((f) => f.path.endsWith('/SKILL.md'))?.path ?? baseFiles?.[0]?.path
      if (skillMdPath) {
        draft.updateContent(skillMdPath, input.skill_md_content)
        draft.setSelectedPath(skillMdPath)
      }
    }
    if (mode === 'create' && input.display_title) setDisplayTitle(input.display_title)
  }

  function currentSkillContext(): string | null {
    const files = draft.buildFinalFiles()
    return (
      "This capability already exists — you are editing it, not creating a new one. " +
      'Use propose_skill_edit for any change, even a full rewrite; never propose_skill here.\n\n' +
      `Current files:\n\n${files.map((f) => `--- ${f.path} ---\n${f.content}`).join('\n\n')}`
    )
  }

  const showCopilot = mode === 'create' || modifying
  const editable = mode === 'create' || (isLatest && modifying)

  return (
    <div className="modal-overlay skill-editor-backdrop" onClick={requestClose}>
      <div className="skill-editor-overlay" onClick={(event) => event.stopPropagation()}>
        <div className="skill-editor-overlay-header">
          <div className="skill-editor-overlay-title-group">
            {mode === 'create' ? (
              <input
                className="text-input skill-editor-title-input"
                placeholder="Display title — also sets the capability's folder name (optional)"
                value={displayTitle}
                onChange={(event) => setDisplayTitle(event.target.value)}
                autoFocus
              />
            ) : (
              <>
                <h2>{skill?.display_title}</h2>
                {versions && (
                  <div className="skill-editor-version-row">
                    <label className="field-label">
                      Version:{' '}
                      <select value={selectedVersion ?? ''} onChange={(event) => setSelectedVersion(event.target.value)}>
                        {versions.map((v) => (
                          <option key={v.version} value={v.version}>
                            v{v.version} · {formatDate(v.created_at)}
                            {v.version === skill?.latestVersion ? ' (latest)' : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                    {!isLatest && <span className="hint">Read-only — switch to latest to edit.</span>}
                  </div>
                )}
              </>
            )}
          </div>
          <button type="button" className="modal-close" onClick={requestClose} aria-label="Close">
            ×
          </button>
        </div>

        {loadError && <p className="field-error" style={{ padding: '0 20px' }}>{loadError}</p>}

        {!baseFiles ? (
          <div className="skill-editor-overlay-body">
            <p className="hint">Loading…</p>
          </div>
        ) : (
          <div className="skill-editor-overlay-body">
            <SkillFileEditor draft={draft} editable={editable} />
            {showCopilot && (
              <CopilotChatPanel
                title="Capability copilot"
                hint="Describe the capability you want — I'll draft its instructions and files for you."
                placeholder={mode === 'create' ? 'Describe the capability you want…' : 'Tell me what to change…'}
                emptyHint='Try: "Guidelines for parsing receipts and PDF playbooks."'
                draftBubbleText="drafted the capability's files. Review or customize below."
                getContext={mode === 'edit' ? currentSkillContext : undefined}
                onDraft={handleDraftInput}
                onActivity={() => setHasChatActivity(true)}
              />
            )}
          </div>
        )}

        <div className="skill-editor-overlay-actions">
          {mode === 'create' ? (
            <button type="button" className="btn btn-primary" onClick={handleCreateClick} disabled={saving}>
              {saving ? 'Creating…' : 'Create capability'}
            </button>
          ) : !modifying ? (
            <button type="button" className="btn btn-primary" onClick={() => setModifying(true)} disabled={!isLatest}>
              Modify
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={handleSaveExisting} disabled={saving}>
                {saving ? 'Saving…' : 'Save as new version'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCancelModify}>
                Cancel
              </button>
            </>
          )}
          {saveOk && <span className="ok">Saved as version {selectedVersion}</span>}
          {saveError && <span className="field-error">{saveError}</span>}
        </div>
      </div>

      {showCloseConfirm && (
        <div
          className="modal-overlay"
          onClick={(event) => {
            event.stopPropagation()
            setShowCloseConfirm(false)
          }}
        >
          <div className="modal modal-small" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>Discard unsaved changes?</h2>
            </div>
            <p>Your edits and copilot conversation haven't been saved yet. Closing now will lose them.</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowCloseConfirm(false)}>
                Keep editing
              </button>
              <button type="button" className="btn btn-danger" onClick={onClose}>
                Discard & close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
