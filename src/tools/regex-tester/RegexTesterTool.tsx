import React from 'react'
import { Card, Button, Space, Typography, Tag, Row, Col, Tabs, Select } from 'antd'
import { ClearOutlined, BookOutlined, BuildOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { REGEX_PRESETS } from '@/utils/regex'
import { RegexPatternBar } from './components/RegexPatternBar'
import { RegexHighlightPreview } from './components/RegexHighlightPreview'
import { RegexMatchesList } from './components/RegexMatchesList'
import { RegexReplaceTab } from './components/RegexReplaceTab'
import { RegexBuilderModal } from './components/RegexBuilderModal'
import { RegexCheatSheetModal } from './components/RegexCheatSheetModal'
import { useRegexTester } from './hooks/useRegexTester'

const { Title, Text } = Typography

export const RegexTesterTool: React.FC = () => {
  const rx = useRegexTester()

  return (
    <div className="tool-container">
      <div className="tool-header">
        <div>
          <Title level={4} style={{ margin: 0 }}>
            Regex Tester & Builder
          </Title>
          <Text type="secondary">
            Test regular expressions in real time with match highlighting, capture groups, substitution, and preset templates.
          </Text>
        </div>
        <Space wrap>
          <Button icon={<BookOutlined />} onClick={() => rx.setCheatSheetOpen(true)}>
            Syntax Cheat Sheet
          </Button>
          <Button icon={<BuildOutlined />} type="dashed" onClick={() => rx.setBuilderModalOpen(true)}>
            Quick Regex Builder
          </Button>
          <Button icon={<ClearOutlined />} danger onClick={rx.handleClear}>
            Clear
          </Button>
        </Space>
      </div>

      <Card size="small" style={{ margin: '14px 0' }} className="config-card">
        <Row justify="space-between" align="middle" gutter={[12, 12]}>
          <Col xs={24} md={8}>
            <Space align="center">
              <ThunderboltOutlined style={{ color: '#fa8c16' }} />
              <Text strong>Regex Preset Library:</Text>
            </Space>
          </Col>
          <Col xs={24} md={16}>
            <Select
              placeholder="Choose a preset (Email, Phone, URL, IPv4, Date, Hex...)"
              style={{ width: '100%' }}
              onChange={rx.handleSelectPreset}
              options={REGEX_PRESETS.map((p) => ({
                value: p.id,
                label: (
                  <Space>
                    <Tag color="blue">{p.category.toUpperCase()}</Tag>
                    <span>{p.name}</span>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      — {p.description}
                    </Text>
                  </Space>
                ),
              }))}
            />
          </Col>
        </Row>
      </Card>

      <RegexPatternBar
        pattern={rx.pattern}
        onPatternChange={rx.setPattern}
        flagG={rx.flagG}
        onFlagGChange={rx.setFlagG}
        flagI={rx.flagI}
        onFlagIChange={rx.setFlagI}
        flagM={rx.flagM}
        onFlagMChange={rx.setFlagM}
        flagS={rx.flagS}
        onFlagSChange={rx.setFlagS}
        flagU={rx.flagU}
        onFlagUChange={rx.setFlagU}
        activeFlags={rx.activeFlags}
        isValid={rx.executionResult.isValid}
        error={rx.executionResult.error}
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <RegexHighlightPreview
            testString={rx.testString}
            onTestStringChange={rx.setTestString}
            executionResult={rx.executionResult}
          />
        </Col>
        <Col xs={24} lg={12}>
          <Card className="editor-card">
            <Tabs
              defaultActiveKey="matches"
              items={[
                {
                  key: 'matches',
                  label: `Matches (${rx.executionResult.matchCount})`,
                  children: (
                    <RegexMatchesList
                      matches={rx.executionResult.matches}
                      matchCount={rx.executionResult.matchCount}
                      hasPattern={!!rx.pattern}
                    />
                  ),
                },
                {
                  key: 'replace',
                  label: 'Substitution',
                  children: (
                    <RegexReplaceTab
                      replacePattern={rx.replacePattern}
                      onReplacePatternChange={rx.setReplacePattern}
                      replacedOutput={rx.executionResult.replacedOutput || ''}
                    />
                  ),
                },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <RegexBuilderModal
        open={rx.builderModalOpen}
        onCancel={() => rx.setBuilderModalOpen(false)}
        onApply={(generated) => {
          rx.setPattern(generated)
          rx.setBuilderModalOpen(false)
        }}
      />

      <RegexCheatSheetModal open={rx.cheatSheetOpen} onCancel={() => rx.setCheatSheetOpen(false)} />
    </div>
  )
}
