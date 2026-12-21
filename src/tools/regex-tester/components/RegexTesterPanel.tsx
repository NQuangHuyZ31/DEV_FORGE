import React from 'react'
import { Card, Col, Row, Tabs } from 'antd'
import { useTranslation } from 'react-i18next'
import type { RegexBatchLineResult, RegexExecutionResult } from '../types/regex'
import { RegexBatchPanel } from './RegexBatchPanel'
import { RegexHighlightPreview } from './RegexHighlightPreview'
import { RegexMatchesList } from './RegexMatchesList'
import { RegexReplaceTab } from './RegexReplaceTab'
import { RegexSplitTab } from './RegexSplitTab'

export interface RegexTesterPanelProps {
  pattern: string
  testString: string
  onTestStringChange: (val: string) => void
  replacePattern: string
  onReplacePatternChange: (val: string) => void
  batchInput: string
  onBatchInputChange: (val: string) => void
  executionResult: RegexExecutionResult
  splitParts: string[]
  batchResults: RegexBatchLineResult[]
}

export const RegexTesterPanel: React.FC<RegexTesterPanelProps> = (props) => {
  const { t } = useTranslation()
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <RegexHighlightPreview
          testString={props.testString}
          onTestStringChange={props.onTestStringChange}
          executionResult={props.executionResult}
        />
      </Col>
      <Col xs={24} lg={12}>
        <Card className="editor-card">
          <Tabs
            defaultActiveKey="matches"
            items={[
              {
                key: 'matches',
                label: t('regexTester.tabMatches', { count: props.executionResult.matchCount }),
                children: (
                  <RegexMatchesList
                    matches={props.executionResult.matches}
                    matchCount={props.executionResult.matchCount}
                    hasPattern={!!props.pattern}
                  />
                ),
              },
              {
                key: 'replace',
                label: t('regexTester.tabSubstitution'),
                children: (
                  <RegexReplaceTab
                    replacePattern={props.replacePattern}
                    onReplacePatternChange={props.onReplacePatternChange}
                    replacedOutput={props.executionResult.replacedOutput || ''}
                  />
                ),
              },
              {
                key: 'split',
                label: t('regexTester.tabSplit', { count: props.splitParts.length }),
                children: <RegexSplitTab parts={props.splitParts} hasPattern={!!props.pattern} />,
              },
              {
                key: 'batch',
                label: t('regexTester.tabBatch'),
                children: (
                  <RegexBatchPanel
                    batchInput={props.batchInput}
                    onBatchInputChange={props.onBatchInputChange}
                    results={props.batchResults}
                  />
                ),
              },
            ]}
          />
        </Card>
      </Col>
    </Row>
  )
}
