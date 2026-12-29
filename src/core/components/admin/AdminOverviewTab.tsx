import React from 'react'
import { Card, Col, Row, Statistic, Table, Tag } from 'antd'
import { BarChartOutlined, MessageOutlined, RiseOutlined, UserOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { AdminOverview, AdminTopTool } from '@/core/types/admin'

interface Props {
  overview: AdminOverview | null
  loading: boolean
}

export const AdminOverviewTab: React.FC<Props> = ({ overview, loading }) => {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-4">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" loading={loading}>
            <Statistic title={t('admin.totalUsers')} value={overview?.total_users ?? 0} prefix={<UserOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" loading={loading}>
            <Statistic title={t('admin.newUsers7d')} value={overview?.new_users_7d ?? 0} prefix={<RiseOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" loading={loading}>
            <Statistic title={t('admin.toolEvents7d')} value={overview?.tool_events_7d ?? 0} prefix={<BarChartOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" loading={loading}>
            <Statistic title={t('admin.openTickets')} value={overview?.open_tickets ?? 0} prefix={<MessageOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card size="small" title={t('admin.topTools30d')}>
        <Table<AdminTopTool>
          rowKey="tool_id"
          size="small"
          loading={loading}
          pagination={false}
          dataSource={overview?.top_tools ?? []}
          columns={[
            {
              title: t('admin.colTool'),
              dataIndex: 'tool_id',
              render: (id: string) => (
                <Tag color="blue">{t(`tools.${id}`, { defaultValue: id })}</Tag>
              ),
            },
            {
              title: t('admin.colHits'),
              dataIndex: 'hits',
              width: 120,
            },
          ]}
        />
      </Card>
    </div>
  )
}
