import React, { useState } from 'react'
import { Button, Card, Col, Empty, List, Row, Space, Tag, Typography } from 'antd'
import { BranchesOutlined, EyeOutlined, LockOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { githubApi } from '../githubApi'
import type { GitHubBranch, GitHubCommitDetail, GitHubCommitItem, GitHubRepoInfo } from '../types'
import { parseRepoSlug } from '../useGitHubCockpit'
import { CommitDetailDrawer } from './CommitDetailDrawer'

const { Text } = Typography

export interface BranchesCommitsPanelProps {
  repoSlug: string
  repoInfo: GitHubRepoInfo | null
  branches: GitHubBranch[]
  activeBranch: string
  commits: GitHubCommitItem[]
  loading: boolean
  onSelectBranch: (branch: string) => void
}

export const BranchesCommitsPanel: React.FC<BranchesCommitsPanelProps> = ({
  repoSlug,
  repoInfo,
  branches,
  activeBranch,
  commits,
  loading,
  onSelectBranch,
}) => {
  const { t } = useTranslation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detail, setDetail] = useState<GitHubCommitDetail | null>(null)

  const handleInspectCommit = async (sha: string) => {
    const parsed = parseRepoSlug(repoSlug)
    if (!parsed) return
    setDrawerOpen(true)
    setDetailLoading(true)
    try {
      setDetail(await githubApi.getCommitDetail(parsed.owner, parsed.repo, sha))
    } finally {
      setDetailLoading(false)
    }
  }

  return (
    <>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card
            title={<Space><BranchesOutlined /><Text strong>{t('integrations.branchesTitle', { count: branches.length })}</Text></Space>}
            extra={repoInfo && <Tag color={repoInfo.private ? 'gold' : 'green'}>{repoInfo.private ? <><LockOutlined /> Private</> : 'Public'}</Tag>}
          >
            {branches.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('integrations.loadRepoHint')} />
            ) : (
              <List
                size="small"
                loading={loading}
                dataSource={branches}
                renderItem={(b) => (
                  <List.Item
                    className={`cursor-pointer rounded px-2 ${b.name === activeBranch ? 'bg-blue-500/10' : ''}`}
                    onClick={() => onSelectBranch(b.name)}
                  >
                    <Space wrap>
                      <Text strong={b.name === activeBranch}>{b.name}</Text>
                      {b.is_default && <Tag color="blue">{t('integrations.defaultTag')}</Tag>}
                      {b.protected && <Tag color="orange">{t('integrations.protectedTag')}</Tag>}
                    </Space>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <Card title={<Space><Text strong>{t('integrations.commitsTitle')}</Text><Tag color="cyan">{activeBranch}</Tag></Space>}>
            {commits.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('integrations.noCommits')} />
            ) : (
              <List
                size="small"
                loading={loading}
                dataSource={commits}
                renderItem={(c) => (
                  <List.Item
                    actions={[
                      <Button key="view" size="small" icon={<EyeOutlined />} onClick={() => void handleInspectCommit(c.sha)}>
                        {t('integrations.viewDiff')}
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={<Space wrap><Tag className="monospace-editor">{c.short_sha}</Tag><Text strong>{c.message.split('\n')[0]}</Text></Space>}
                      description={<Text type="secondary" className="text-xs">{c.author_name} • {new Date(c.date).toLocaleString()}</Text>}
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>

      <CommitDetailDrawer open={drawerOpen} loading={detailLoading} detail={detail} onClose={() => setDrawerOpen(false)} />
    </>
  )
}
