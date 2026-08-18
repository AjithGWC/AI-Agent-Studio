import { useRef, useState } from 'react'
import type { FileAsset } from '../types'
import { EmptyState } from '../components/EmptyState'
import { formatRelativeTime } from '../utils/time'

interface FilesPageProps {
  files: FileAsset[]
  onUpload: (input: { file: File }) => void
  onDelete: (id: string) => void
}

export function FilesPage({ files, onUpload, onDelete }: FilesPageProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [viewingFile, setViewingFile] = useState<FileAsset | null>(null)

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    onUpload({ file })
    event.target.value = ''
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Files</h1>
          <p className="page-subtitle">Project files and content assets available to your agents.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
          Upload
        </button>
        <input ref={inputRef} type="file" hidden onChange={handleFileChange} />
      </div>

      {files.length === 0 ? (
        <EmptyState message="No files found." actionLabel="Upload" onAction={() => inputRef.current?.click()} />
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Updated</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {files.map((file) => (
              <tr key={file.id}>
                <td>{file.name}</td>
                <td>{file.type}</td>
                <td>{formatRelativeTime(file.updated_at)}</td>
                <td className="table-actions">
                  <button type="button" className="link-btn" onClick={() => setViewingFile(file)}>
                    View
                  </button>
                  <button type="button" className="link-btn link-btn-danger" onClick={() => onDelete(file.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
