import type { IdType } from '../utils/uuid'

export const UUID_ID_OPTIONS: Array<{ label: string; value: IdType }> = [
  { label: 'UUID v4', value: 'v4' },
  { label: 'UUID v7', value: 'v7' },
  { label: 'UUID v1', value: 'v1' },
  { label: 'ULID', value: 'ulid' },
  { label: 'NanoID', value: 'nanoid' },
  { label: 'NIL', value: 'nil' },
  { label: 'MAX', value: 'max' },
]
