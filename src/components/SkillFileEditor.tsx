import { useState, type FormEvent } from 'react'
import type { SkillDraft } from '../hooks/useSkillDraft'
import { TrashIcon } from './icons'

interface SkillFileEditorProps {
  draft: SkillDraft
  editable: boolean
}

export function SkillFileEditor({ draft, editable }: SkillFileEditorProps) {
  const { visiblePaths, selectedPath, setSelectedPath, selectedNode, updateContent, addFile, deleteFile, topLevelDir } = draft
  const [newFilePath, setNewFilePath] = useState('')

  function handleAddFile(e: FormEvent) {
    e.preventDefault()
    addFile(newFilePath)
    setNewFilePath('')
  }

  return (
    <div className="skill-file-editor">
      <div className="skill-file-tree">
        <ul className="skill-file-tree-list">
          {visiblePaths.map((path) => (
            <li key={path} className={path === selectedPath ? 'active' : ''}>
              <button type="button" className="link-btn skill-file-tree-item" title={path} onClick={() => setSelectedPath(path)}>
                {path}
              </button>
              {editable && (
                <button
                  type="button"
                  className="link-btn skill-file-tree-remove"
                  onClick={() => deleteFile(path)}
                  aria-label={`Delete ${path}`}
                >
                  <TrashIcon size="xs" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {editable && (
          <form onSubmit={handleAddFile} className="skill-file-add-form">
            {topLevelDir && <span className="hint mono skill-file-add-prefix">{topLevelDir}/</span>}
            <input
              className="text-input mono"
              value={newFilePath}
              onChange={(e) => setNewFilePath(e.target.value)}
              placeholder="references/playbook.md"
            />
            <button type="submit" className="btn btn-secondary btn-block">
              Add file
            </button>
          </form>
        )}
      </div>

      <div className="skill-file-content">
        {!selectedNode && <p className="hint">Select a file.</p>}
        {selectedNode && selectedNode.is_binary && <p className="hint">Binary file — not editable here.</p>}
        {selectedNode && !selectedNode.is_binary && (
          <textarea
            className="text-input mono skill-file-textarea"
            value={selectedNode.content ?? ''}
            onChange={(e) => updateContent(selectedNode.path, e.target.value)}
            disabled={!editable}
          />
        )}
      </div>
    </div>
  )
}
