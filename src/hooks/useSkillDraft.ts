import { useMemo, useState } from 'react'
import type { SkillFile } from '../types'

export interface SkillDraft {
  edits: Record<string, string>
  deletes: Set<string>
  selectedPath: string | null
  setSelectedPath: (path: string | null) => void
  topLevelDir: string | null
  visiblePaths: string[]
  selectedNode: SkillFile | null
  updateContent: (path: string, content: string) => void
  addFile: (rawPath: string) => void
  deleteFile: (path: string) => void
  reset: () => void
  buildFinalFiles: () => { path: string; content: string }[]
}

// Shared editing state for a capability's file bundle — used by the create
// and edit flows of the capability editor, so the file-tree/edit-buffer logic
// lives in exactly one place. Mirrors the reference app's useSkillDraft.
export function useSkillDraft(baseFiles: SkillFile[] | null): SkillDraft {
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [deletes, setDeletes] = useState<Set<string>>(new Set())
  const [selectedPath, setSelectedPath] = useState<string | null>(null)

  // The Skills API requires every file in a bundle to share the same
  // top-level directory, so newly added files must be nested under whatever
  // directory the existing files (the template, or the loaded version) use —
  // the user never types it themselves.
  const topLevelDir = useMemo(() => baseFiles?.[0]?.path.split('/')[0] || null, [baseFiles])

  const visiblePaths = useMemo(() => {
    if (!baseFiles) return []
    const basePaths = baseFiles.map((f) => f.path).filter((p) => !deletes.has(p))
    const addedPaths = Object.keys(edits).filter((p) => !basePaths.includes(p))
    return [...basePaths, ...addedPaths].sort()
  }, [baseFiles, edits, deletes])

  const selectedNode = useMemo((): SkillFile | null => {
    if (!selectedPath) return null
    const base = baseFiles?.find((f) => f.path === selectedPath)
    if (selectedPath in edits) {
      return { path: selectedPath, is_binary: false, size: edits[selectedPath].length, content: edits[selectedPath] }
    }
    return base || null
  }, [selectedPath, baseFiles, edits])

  function updateContent(path: string, content: string) {
    setEdits((prev) => ({ ...prev, [path]: content }))
  }

  function addFile(rawPath: string) {
    const rest = rawPath.trim().replace(/^\/+/, '')
    if (!rest) return
    const path = topLevelDir ? `${topLevelDir}/${rest}` : rest
    setEdits((prev) => ({ ...prev, [path]: '' }))
    setDeletes((prev) => {
      const next = new Set(prev)
      next.delete(path)
      return next
    })
    setSelectedPath(path)
  }

  function deleteFile(path: string) {
    if (path in edits) {
      setEdits((prev) => {
        const next = { ...prev }
        delete next[path]
        return next
      })
    } else {
      setDeletes((prev) => new Set(prev).add(path))
    }
    if (selectedPath === path) setSelectedPath(null)
  }

  function reset() {
    setEdits({})
    setDeletes(new Set())
  }

  function buildFinalFiles() {
    return visiblePaths.map((path) => ({
      path,
      content: path in edits ? edits[path] : baseFiles?.find((f) => f.path === path)?.content ?? '',
    }))
  }

  return {
    edits,
    deletes,
    selectedPath,
    setSelectedPath,
    topLevelDir,
    visiblePaths,
    selectedNode,
    updateContent,
    addFile,
    deleteFile,
    reset,
    buildFinalFiles,
  }
}
