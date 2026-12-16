import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, Button, Row, Col, Input, Tag, Upload, Descriptions, Alert, Typography } from 'antd'
import { UploadOutlined, DownloadOutlined } from '@ant-design/icons'
import { CopyButton } from '@/core/components/common/CopyButton'
import { useBase64File } from '../hooks/useBase64File'

const { TextArea } = Input
const { Text } = Typography
const { Dragger } = Upload

export interface Base64FileTabProps {
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const Base64FileTab: React.FC<Base64FileTabProps> = ({ onRegisterExport }) => {
  const { t } = useTranslation()
  const state = useBase64File()

  useEffect(() => {
    onRegisterExport?.(() => ({
      content: state.fileDataUrl || state.fileDecodeInput,
      filename: 'data-url.txt',
    }))
  }, [onRegisterExport, state.fileDataUrl, state.fileDecodeInput])

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}>
        <Card title={t('base64.fileToBase64Title')}>
          <Dragger
            beforeUpload={state.handleFileUpload}
            showUploadList={false}
            style={{ padding: '20px 0', marginBottom: 16 }}
          >
            <p className="ant-upload-drag-icon">
              <UploadOutlined style={{ fontSize: 32, color: '#1677ff' }} />
            </p>
            <p className="ant-upload-text">{t('base64.dragFileText')}</p>
            <p className="ant-upload-hint">
              {t('base64.dragFileHint')}
            </p>
          </Dragger>

          {state.fileDataUrl && (
            <div>
              <Descriptions size="small" bordered column={1} style={{ marginBottom: 12 }}>
                <Descriptions.Item label={t('base64.fileName')}>{state.fileName}</Descriptions.Item>
                <Descriptions.Item label={t('base64.mimeType')}>
                  <Tag color="geekblue">{state.fileMime}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label={t('base64.fileSize')}>
                  {(state.fileSize / 1024).toFixed(1)} KB (Base64: {(state.fileDataUrl.length / 1024).toFixed(1)} KB)
                </Descriptions.Item>
              </Descriptions>

              <div style={{ marginBottom: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <CopyButton text={state.cleanFileBase64} label={t('base64.copyRawBase64')} size="small" />
                <CopyButton text={state.fileDataUrl} label={t('base64.copyDataUrl')} type="primary" size="small" />
                <CopyButton
                  text={`<img src="${state.fileDataUrl}" alt="${state.fileName}" />`}
                  label={t('base64.copyHtmlImg')}
                  size="small"
                />
              </div>

              <TextArea value={state.fileDataUrl} readOnly rows={8} className="monospace-editor" />
            </div>
          )}
        </Card>
      </Col>

      <Col xs={24} lg={12}>
        <Card
          title={t('base64.base64ToFileTitle')}
          extra={
            state.fileDecodeInput && (
              <Button type="primary" icon={<DownloadOutlined />} size="small" onClick={state.handleDownloadDecoded}>
                {t('base64.downloadFile')}
              </Button>
            )
          }
        >
          <div style={{ marginBottom: 12 }}>
            <Text strong>{t('base64.pasteDataUrlLabel')}</Text>
            <TextArea
              value={state.fileDecodeInput}
              onChange={(e) => state.handleDecodeInputChange(e.target.value)}
              placeholder={t('base64.pasteDataUrlPlaceholder')}
              rows={6}
              className="monospace-editor"
              style={{ marginTop: 6 }}
            />
          </div>

          {state.fileError && (
            <Alert type="error" showIcon message={state.fileError} style={{ marginBottom: 12 }} />
          )}

          {state.imagePreviewUrl ? (
            <div style={{ textAlign: 'center', padding: 16, background: 'var(--code-bg, rgba(0,0,0,0.02))', borderRadius: 8 }}>
              <Text strong style={{ display: 'block', marginBottom: 8 }}>
                {t('base64.imageLivePreview')}
              </Text>
              <img
                src={state.imagePreviewUrl}
                alt="Decoded Preview"
                style={{
                  maxWidth: '100%',
                  maxHeight: 200,
                  objectFit: 'contain',
                  borderRadius: 4,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                }}
              />
            </div>
          ) : (
            state.fileDecodeInput && (
              <Alert
                type="info"
                showIcon
                message={t('base64.binaryDetected')}
                description={t('base64.binaryDetectedDesc')}
              />
            )
          )}
        </Card>
      </Col>
    </Row>
  )
}
