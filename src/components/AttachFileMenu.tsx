import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { api, ApiError } from '../api/client'
import type { ApiFileSummary } from '../api/types'
import { FileIcon, PaperclipIcon, PlusIcon } from './icons'

function formatSize(bytes?: number | null) {
  if (bytes == null) return ''
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

interface AttachFileMenuProps {
  resolveSessionId: () => Promise<string>
  scope?: 'session' | 'copilot'
  onAttached: (result: unknown, filename: string) => void
  disabled?: boolean
}

export function AttachFileMenu({
  resolveSessionId,
  scope = 'session',
  onAttached,
  disabled = false,
}: AttachFileMenuProps) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ left: number; bottom: number } | null>(null)
  const [files, setFiles] = useState<ApiFileSummary[] | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [busyFileId, setBusyFileId] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function updateCoords() {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    setCoords({ left: rect.left, bottom: window.innerHeight - rect.top + 8 })
  }

  useEffect(() => {
    if (!open) return
    updateCoords()
    function onOutside(e: MouseEvent) {
      if (
        buttonRef.current?.contains(e.target as Node) ||
        popoverRef.current?.contains(e.target as Node)
      ) {
        return
      }
      setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    window.addEventListener('resize', updateCoords)
    window.addEventListener('scroll', updateCoords, true)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      window.removeEventListener('resize', updateCoords)
      window.removeEventListener('scroll', updateCoords, true)
    }
  }, [open])

  function handleToggle() {
    if (disabled) return
    setError(null)
    setOpen((v) => !v)
    if (!files) {
      setListError(null)
      const fetchPromise = scope === 'copilot' ? api.copilot.listFiles() : api.files.list()
      fetchPromise
        .then((res) => setFiles(res.files || []))
        .catch((err) => setListError(err instanceof ApiError ? err.message : String(err)))
    }
  }

  async function attachFileId(fileId: string, filename: string) {
    const sessionId = await resolveSessionId()
    let result: unknown
    if (scope === 'copilot') {
      result = await api.copilot.attachFile(sessionId, { file_id: fileId })
    } else {
      result = await api.sessions.attachFile(sessionId, { file_id: fileId })
    }
    onAttached(result, filename)
  }

  async function handlePickExisting(file: ApiFileSummary) {
    setError(null)
    setBusyFileId(file.id)
    try {
      await attachFileId(file.id, file.filename)
      setOpen(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err))
    } finally {
      setBusyFileId(null)
    }
  }

  async function handleUploadChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setUploading(true)
    try {
      const uploaded =
        scope === 'copilot' ? await api.copilot.uploadFile(file) : await api.files.upload(file)
      await attachFileId(uploaded.id, uploaded.filename)
      setFiles((prev) => (prev ? [uploaded, ...prev] : [uploaded]))
      setOpen(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err))
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="attach-file-menu" style={{ display: 'inline-flex', alignItems: 'center' }}>
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        onClick={handleToggle}
        disabled={disabled}
        aria-label="Upload a file"
        title="Upload a file"
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '6px',
          borderRadius: 'var(--radius-sm)',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <PaperclipIcon size="sm" />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={popoverRef}
            className="attach-file-popover panel"
            style={{
              position: 'fixed',
              left: Math.max(12, coords.left),
              bottom: coords.bottom,
              zIndex: 9999,
              width: 280,
              maxHeight: 340,
              display: 'flex',
              flexDirection: 'column',
              padding: '8px',
              boxShadow: 'var(--shadow-xl)',
              background: 'var(--surface-raised)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-block"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                fontSize: 12,
                padding: '8px',
              }}
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <PlusIcon size="xs" />
              <span>{uploading ? 'Uploading…' : 'Upload from device'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              style={{ display: 'none' }}
              onChange={handleUploadChange}
            />

            {error && (
              <p className="error" style={{ color: 'var(--danger)', margin: '6px 4px', fontSize: 12 }}>
                {error}
              </p>
            )}

            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                margin: '8px 4px 4px',
              }}
            >
              Already uploaded
            </div>

            <div
              className="attach-file-list"
              style={{ overflowY: 'auto', maxHeight: 200, display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              {listError && (
                <p className="error" style={{ color: 'var(--danger)', margin: '6px 4px', fontSize: 12 }}>
                  {listError}
                </p>
              )}
              {!files && !listError && (
                <p className="hint" style={{ color: 'var(--text-muted)', margin: '6px 4px', fontSize: 12 }}>
                  Loading…
                </p>
              )}
              {files && files.length === 0 && (
                <p className="hint" style={{ color: 'var(--text-muted)', margin: '6px 4px', fontSize: 12 }}>
                  No files uploaded yet.
                </p>
              )}
              {files &&
                files.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className="link-btn"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      textAlign: 'left',
                      padding: '6px 8px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'transparent',
                      color: 'var(--text-body)',
                      fontSize: 12,
                      width: '100%',
                      overflow: 'hidden',
                      cursor: 'pointer',
                    }}
                    onClick={() => handlePickExisting(f)}
                    disabled={busyFileId === f.id}
                  >
                    <FileIcon size="xs" />
                    <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {f.filename}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {busyFileId === f.id ? 'Attaching…' : formatSize(f.size_bytes)}
                    </span>
                  </button>
                ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
