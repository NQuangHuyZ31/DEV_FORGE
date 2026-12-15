import type { ApiFolder } from '../types/apiClient'

export interface FolderSelectOption {
  value: string
  label: string
}

export function formatFolderOptions(folders: ApiFolder[]): FolderSelectOption[] {
  const byId = new Map(folders.map((f) => [f.id, f]))

  const buildPath = (folder: ApiFolder): string => {
    const parts: string[] = [folder.name]
    let current = folder
    const visited = new Set<string>([folder.id])
    while (current.parentId && byId.has(current.parentId) && !visited.has(current.parentId)) {
      const parent = byId.get(current.parentId) as ApiFolder
      parts.unshift(parent.name)
      visited.add(parent.id)
      current = parent
    }
    return parts.join(' / ')
  }

  return folders
    .map((f) => ({ value: f.id, label: buildPath(f) }))
    .sort((a, b) => a.label.localeCompare(b.label))
}

export function collectDescendantFolderIds(folders: ApiFolder[], rootId: string): string[] {
  const ids = [rootId]
  const queue = [rootId]
  while (queue.length > 0) {
    const current = queue.shift() as string
    for (const f of folders) {
      if (f.parentId === current && !ids.includes(f.id)) {
        ids.push(f.id)
        queue.push(f.id)
      }
    }
  }
  return ids
}
