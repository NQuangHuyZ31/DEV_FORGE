import React from 'react'
import type { KeyValuePair } from '@/core/types/http'
import { KeyValueEditor } from './KeyValueEditor'

interface HeadersTabProps {
  headers: KeyValuePair[]
  onHeadersChange: (headers: KeyValuePair[]) => void
}

export const HeadersTab: React.FC<HeadersTabProps> = ({ headers, onHeadersChange }) => (
  <KeyValueEditor
    items={headers}
    onChange={onHeadersChange}
    description="HTTP headers sent with the request."
    addLabel="Add Header"
    emptyText="No custom headers"
    keyPlaceholder="Header name (e.g., Accept)"
    valuePlaceholder="Value (e.g., application/json)"
  />
)
