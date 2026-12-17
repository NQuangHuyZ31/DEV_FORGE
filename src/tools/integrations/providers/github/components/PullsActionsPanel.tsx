import React from 'react'
import { Button, Card, Col, Empty, List, Row, Space, Tag, Typography } from 'antd'
import { PullRequestOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { GitHubPullItem, GitHubWorkflowRun } from '../types'

const { Text } = Typography

export interface PullsActionsPanelProps {
  pulls: GitHubPullItem[]
  runs: GitHubWorkflowRun[]
  hasMorePulls: boolean
  loadingMorePulls: boolean
  loading: boolean
  onLoadMorePulls: () => void
}

export const PullsActionsPanel: React.FC<PullsActionsPanelProps> = ({
  pulls,
  runs,
  hasMorePulls,
  loadingMorePulls,
  loading,
  onLoadMorePulls,
}) => {
  const { t } = useTranslation()
  const openCount = pulls.filter((p) => p.state === 'open').length
  const closedCount = pulls.length - openCount

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card
          title={<Space><PullRequestOutlined /><Text strong>{t('integrations.pullsTitle', { count: pulls.length })}</Text></Space>}
          extra={
            <Space size={4}>
              <Tag color="green" className="!m-0 text-[11px]">{t('integrations.openCount', { count: openCount })}</Tag>
              <Tag color="default" className="!m-0 text-[11px]">{t('integrations.closedCount', { count: closedCount })}</Tag>
            </Space>
          }
        >
          {pulls.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('integrations.noPulls')} />
          ) : (
            <>
              <List
                size="small"
                loading={loading}
                dataSource={pulls}
                renderItem={(pr) => {
                  const tagColor = pr.state === 'open' ? 'green' : pr.merged ? 'purple' : 'default'
                  const stateLabel = pr.state === 'open' ? 'open' : pr.merged ? 'merged' : 'closed'
                  return (
                    <List.Item>
                      <List.Item.Meta
                        title={
                          <Space wrap>
                            <Tag color={tagColor}>#{pr.number} {stateLabel}</Tag>
                            <a href={pr.html_url} target="_blank" rel="noreferrer">{pr.title}</a>
                          </Space>
                        }
                        description={<Text type="secondary" className="text-xs">{pr.head_ref} → {pr.base_ref} • @{pr.user}</Text>}
                      />
                    </List.Item>
                  )
                }}
              />
              {hasMorePulls && (
                <div className="mt-3 text-center">
                  <Button size="small" loading={loadingMorePulls} onClick={onLoadMorePulls}>{t('integrations.loadMorePulls')}</Button>
                </div>
              )}
            </>
          )}
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card title={<Space><ThunderboltOutlined /><Text strong>{t('integrations.actionsTitle', { count: runs.length })}</Text></Space>}>
          {runs.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('integrations.noRuns')} />
          ) : (
            <List
              size="small"
              loading={loading}
              dataSource={runs}
              renderItem={(run) => {
                const color = run.conclusion === 'success' ? 'success' : run.conclusion === 'failure' ? 'error' : 'processing'
                return (
                  <List.Item>
                    <List.Item.Meta
                      title={
                        <Space wrap>
                          <Tag color={color}>{run.conclusion ?? run.status}</Tag>
                          <a href={run.html_url} target="_blank" rel="noreferrer">{run.name}</a>
                        </Space>
                      }
                      description={<Text type="secondary" className="text-xs">{run.head_branch} • {new Date(run.created_at).toLocaleString()}</Text>}
                    />
                  </List.Item>
                )
              }}
            />
          )}
        </Card>
      </Col>
    </Row>
  )
}
