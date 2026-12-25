import React from 'react'
import { Card, Skeleton } from 'antd'

export const ToolPageSkeleton: React.FC = () => (
  <div className="space-y-4 py-2 min-h-[360px]" aria-busy="true" aria-label="Loading tool">
    <Card size="small">
      <Skeleton active title={{ width: '32%' }} paragraph={{ rows: 1, width: ['58%'] }} />
    </Card>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card size="small">
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
      <Card size="small">
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    </div>
  </div>
)
