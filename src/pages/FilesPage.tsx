import { useRef, useState, useMemo } from 'react'
import type { FileAsset } from '../types'
import { EmptyState } from '../components/EmptyState'
import { formatRelativeTime } from '../utils/time'
import { useModalOpenSignal } from '../context/ModalVisibilityContext'
import {
  FilesIcon,
  SearchIcon,
} from '../components/icons'

interface FilesPageProps {
  files: FileAsset[]
  onUpload: (input: { file: File }) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export function FilesPage({ files, onUpload, onDelete }: FilesPageProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [viewingFile, setViewingFile] = useState<FileAsset | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  useModalOpenSignal(viewingFile != null)

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    setUploading(true)
    try {
      await onUpload({ file })
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      await onDelete(id)
    } finally {
      setDeletingId(null)
    }
  }

  const filteredFiles = useMemo(() => {
    return files.filter(
      (f) =>
        f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.type.toLowerCase().includes(searchQuery.toLowerCase()),
    )
  }, [files, searchQuery])

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Files</h1>
          <p className="page-subtitle">Project files and content assets available to your agents.</p>
        </div>
        <button type="button" className="btn btn-primary" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
        <input ref={inputRef} type="file" hidden disabled={uploading} onChange={handleFileChange} />
      </div>

      <div className="filter-search-toolbar">
        <div className="search-input-wrap">
          <SearchIcon size="sm" />
          <input
            type="text"
            placeholder="Search files…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {filteredFiles.length === 0 ? (
        <EmptyState message="No files found." actionLabel="Upload" onAction={() => inputRef.current?.click()} />
      ) : (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Updated</th>
                <th aria-label="Actions" style={{ textAlign: 'right' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredFiles.map((file) => (
                <tr key={file.id}>
                  <td>
                    <div className="table-file-name">
                      <span className="icon-chip icon-chip-sm" style={{ '--icon-accent': 'var(--teal)' } as any}>
                        <FilesIcon size="sm" />
                      </span>
                      <strong>{file.name}</strong>
                    </div>
                  </td>
                  <td>
                    <span className="file-type-pill mono">{file.type}</span>
                  </td>
                  <td>
                    <span className="mini-list-time mono">{formatRelativeTime(file.updated_at)}</span>
                  </td>
                  <td className="table-actions" style={{ textAlign: 'right' }}>
                    <button type="button" className="link-btn" onClick={() => setViewingFile(file)}>
                      View
                    </button>
                    <button
                      type="button"
                      className="link-btn link-btn-danger"
                      disabled={deletingId === file.id}
                      onClick={() => handleDelete(file.id)}
                    >
                      {deletingId === file.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewingFile && (
        <div className="modal-overlay" onClick={() => setViewingFile(null)}>
          <div className="modal modal-small" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>{viewingFile.name}</h2>
              <button type="button" className="modal-close" onClick={() => setViewingFile(null)} aria-label="Close">
                ×
              </button>
            </div>
            <p>
              <span className="meta-label">Type</span> {viewingFile.type}
            </p>
            <p>
              <span className="meta-label">Updated</span> {formatRelativeTime(viewingFile.updated_at)}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
