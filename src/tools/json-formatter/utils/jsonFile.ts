import { downloadBlob, readTextFile } from '@/core/file'

export function readJsonFile(file: File): Promise<string> {
  return readTextFile(file)
}

export function downloadJsonFile(content: string, filename = 'formatted.json'): void {
  downloadBlob(content, filename, 'application/json;charset=utf-8')
}
