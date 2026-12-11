import React from 'react'
import type { KeyValuePair } from '@/core/types/http'
import { KeyValueEditor } from './KeyValueEditor'

interface ParamsTabProps {
  params: KeyValuePair[]
  onParamsChange: (params: KeyValuePair[]) => void
}

export const ParamsTab: React.FC<ParamsTabProps> = ({ params, onParamsChange }) => (
  <KeyValueEditor
    items={params}
    onChange={onParamsChange}
    description="Query parameters appended to the URL query string."
    addLabel="Add Param"
    emptyText="No query parameters configured"
    keyPlaceholder="Key"
    valuePlaceholder="Value"
  />
)
