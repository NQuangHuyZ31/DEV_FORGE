import React, { useMemo, useState } from 'react'
import { Alert, Button, Card, Descriptions, Input, Space, Table, Tag, Typography } from 'antd'
import { DeleteOutlined, PlusOutlined, SortAscendingOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '@/core/components/common/CopyButton'
import { SAMPLE_PARSER_URL } from '../configs/urlPresets'
import type { UrlQueryParam } from '../types/url'
import { buildUrlFromParts, parseUrlDetails } from '../utils/urlParser'

const { Text } = Typography

export const UrlParserPanel: React.FC = () => {
  const { t } = useTranslation()
  const [urlInput, setUrlInput] = useState<string>(SAMPLE_PARSER_URL)
  const parsed = useMemo(() => parseUrlDetails(urlInput), [urlInput])

  const syncParams = (nextParams: UrlQueryParam[]) => {
    const built = buildUrlFromParts(urlInput, nextParams)
    if (built.success) setUrlInput(built.result)
  }

  const handleParamChange = (index: number, field: 'key' | 'value', val: string) => {
    const next = parsed.params.map((item, idx) => (idx === index ? { ...item, [field]: val } : item))
    syncParams(next)
  }

  const handleAddParam = () => {
    const base = urlInput.includes('?') ? `${urlInput}&param=` : `${urlInput}?param=`
    const built = buildUrlFromParts(base, [...parsed.params, { id: `new-${Date.now()}`, key: 'new_key', value: 'value' }])
    if (built.success) setUrlInput(built.result)
  }

  const handleSortParams = () => {
    const sorted = [...parsed.params].sort((a, b) => a.key.localeCompare(b.key))
    syncParams(sorted)
  }

  return (
    <Space orientation="vertical" style={{ width: '100%', marginTop: 16 }} size="middle">
      <Card className="config-card">
        <Space orientation="vertical" style={{ width: '100%' }} size="small">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Text strong>{t('urlEncoder.parseEditTitle')}</Text>
            <Space size="small">
              <Button size="small" onClick={() => setUrlInput(SAMPLE_PARSER_URL)}>{t('urlEncoder.loadSampleUrl')}</Button>
              <CopyButton text={urlInput} size="small" label={t('urlEncoder.copyUrl')} />
            </Space>
          </div>
          <Input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://example.com/path?foo=bar#hash" className="monospace-editor" />
        </Space>
      </Card>

      {!parsed.valid ? (
        <Alert type="warning" showIcon title={t('urlEncoder.invalidUrl')} description={parsed.error} />
      ) : (
        <>
          <Card title={<Text strong>{t('urlEncoder.urlComponents')}</Text>}>
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label={t('urlEncoder.protocol')}><Tag color="blue">{parsed.protocol}</Tag></Descriptions.Item>
              <Descriptions.Item label={t('urlEncoder.origin')}><Text code>{parsed.origin}</Text></Descriptions.Item>
              <Descriptions.Item label={t('urlEncoder.host')}><Text code>{parsed.host}</Text></Descriptions.Item>
              <Descriptions.Item label={t('urlEncoder.port')}><Text code>{parsed.port || t('urlEncoder.defaultPort')}</Text></Descriptions.Item>
              <Descriptions.Item label={t('urlEncoder.pathname')}><Text code>{parsed.pathname}</Text></Descriptions.Item>
              <Descriptions.Item label={t('urlEncoder.hash')}><Text code>{parsed.hash || t('urlEncoder.noneHash')}</Text></Descriptions.Item>
            </Descriptions>
          </Card>

          <Card
            title={<Space><Text strong>{t('urlEncoder.queryParams')}</Text><Tag color="cyan">{parsed.params.length}</Tag></Space>}
            extra={
              <Space size="small">
                <Button size="small" icon={<SortAscendingOutlined />} onClick={handleSortParams} disabled={parsed.params.length < 2}>{t('urlEncoder.sortAZ')}</Button>
                <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAddParam}>{t('urlEncoder.addParam')}</Button>
              </Space>
            }
          >
            <Table<UrlQueryParam>
              rowKey="id"
              dataSource={parsed.params}
              pagination={false}
              size="small"
              scroll={{ x: true }}
              columns={[
                {
                  title: t('urlEncoder.keyCol'),
                  dataIndex: 'key',
                  render: (val: string, _row, index) => (
                    <Input size="small" value={val} onChange={(e) => handleParamChange(index, 'key', e.target.value)} />
                  ),
                },
                {
                  title: t('urlEncoder.valueCol'),
                  dataIndex: 'value',
                  render: (val: string, _row, index) => (
                    <Input size="small" value={val} onChange={(e) => handleParamChange(index, 'value', e.target.value)} />
                  ),
                },
                {
                  title: t('urlEncoder.actionCol'),
                  width: 72,
                  render: (_val, _row, index) => (
                    <Button size="small" danger icon={<DeleteOutlined />} onClick={() => syncParams(parsed.params.filter((_, i) => i !== index))} aria-label="Remove param" />
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}
    </Space>
  )
}
