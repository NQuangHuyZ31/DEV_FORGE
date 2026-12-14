import type { DataFormat } from '../utils/jsonConvert'

export const JSON_FORMAT_OPTIONS: Array<{ label: string; value: DataFormat }> = [
  { label: 'JSON', value: 'json' },
  { label: 'YAML', value: 'yaml' },
  { label: 'XML', value: 'xml' },
  { label: 'CSV', value: 'csv' },
]
