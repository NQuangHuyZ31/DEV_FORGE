import React, { useMemo, useState } from 'react'
import { Card, Col, Empty, Row, Segmented, Space, Table, Tag, Typography } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import type { RegexCodeLang, RegexTokenExplanation } from '../types/regex'
import { explainRegex, generateRegexSnippet } from '../utils/regexExplain'

const { Text } = Typography

export interface RegexExplainPanelProps {
  pattern: string
  flags: string
  testString: string
}

const KIND_COLOR: Record<RegexTokenExplanation['kind'], string> = {
  anchor: 'purple',
  escape: 'blue',
  charClass: 'cyan',
  group: 'geekblue',
  quantifier: 'orange',
  alternation: 'magenta',
  literal: 'default',
}

export const RegexExplainPanel: React.FC<RegexExplainPanelProps> = ({ pattern, flags, testString }) => {
  const { t } = useTranslation()
  const [lang, setLang] = useState<RegexCodeLang>('typescript')
  const tokens = useMemo(() => explainRegex(pattern), [pattern])
  const snippet = useMemo(
    () => generateRegexSnippet(lang, pattern, flags, testString || 'sample input'),
    [lang, pattern, flags, testString],
  )

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={<Text strong>{t('regexTester.explainTitle')}</Text>}>
          {tokens.length === 0 ? (
            <Empty description={t('regexTester.explainEmpty')} />
          ) : (
            <Table<RegexTokenExplanation>
              size="small"
              pagination={false}
              scroll={{ y: 360 }}
              rowKey={(row, idx) => `${idx}-${row.token}`}
              dataSource={tokens}
              columns={[
                {
                  title: t('regexTester.colToken'),
                  dataIndex: 'token',
                  width: 110,
                  render: (val: string) => <Text code>{val}</Text>,
                },
                {
                  title: t('regexTester.colType'),
                  dataIndex: 'kind',
                  width: 110,
                  render: (kind: RegexTokenExplanation['kind']) => (
                    <Tag color={KIND_COLOR[kind]}>{kind}</Tag>
                  ),
                },
                { title: t('regexTester.colMeaning'), dataIndex: 'description' },
              ]}
            />
          )}
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card
          title={<Text strong>{t('regexTester.snippetTitle')}</Text>}
          extra={<CopyButton text={snippet} size="small" label={t('regexTester.copyCode')} />}
        >
          <Space orientation="vertical" style={{ width: '100%' }} size="middle">
            <Segmented
              value={lang}
              onChange={(val) => setLang(val as RegexCodeLang)}
              options={[
                { label: 'TS / JS', value: 'typescript' },
                { label: 'PHP (Laravel)', value: 'php' },
                { label: 'Python', value: 'python' },
                { label: 'Go', value: 'go' },
              ]}
            />
            <pre className="monospace-editor p-3 rounded border border-black/10 dark:border-white/10 overflow-x-auto text-xs m-0">
              {snippet}
            </pre>
          </Space>
        </Card>
      </Col>
    </Row>
  )
}
