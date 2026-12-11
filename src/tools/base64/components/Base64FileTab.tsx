import React, { useEffect } from 'react'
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
        <Card title="File / Image ➔ Base64 & Data URL">
          <Dragger
            beforeUpload={state.handleFileUpload}
            showUploadList={false}
            style={{ padding: '20px 0', marginBottom: 16 }}
          >
            <p className="ant-upload-drag-icon">
              <UploadOutlined style={{ fontSize: 32, color: '#1677ff' }} />
            </p>
            <p className="ant-upload-text">Click or drag image / file to encode</p>
            <p className="ant-upload-hint">
              PNG, JPG, GIF, SVG, PDF, or any binary file up to 10MB
            </p>
          </Dragger>

          {state.fileDataUrl && (
            <div>
              <Descriptions size="small" bordered column={1} style={{ marginBottom: 12 }}>
                <Descriptions.Item label="File Name">{state.fileName}</Descriptions.Item>
                <Descriptions.Item label="MIME Type">
                  <Tag color="geekblue">{state.fileMime}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="File Size">
                  {(state.fileSize / 1024).toFixed(1)} KB (Base64: {(state.fileDataUrl.length / 1024).toFixed(1)} KB)
                </Descriptions.Item>
              </Descriptions>

              <div style={{ marginBottom: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <CopyButton text={state.cleanFileBase64} label="Copy Raw Base64" size="small" />
                <CopyButton text={state.fileDataUrl} label="Copy Data URL" type="primary" size="small" />
                <CopyButton
                  text={`<img src="${state.fileDataUrl}" alt="${state.fileName}" />`}
                  label="Copy HTML <img> Tag"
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
          title="Base64 ➔ Preview & Download File"
          extra={
            state.fileDecodeInput && (
              <Button type="primary" icon={<DownloadOutlined />} size="small" onClick={state.handleDownloadDecoded}>
                Download File
              </Button>
            )
          }
        >
          <div style={{ marginBottom: 12 }}>
            <Text strong>Paste Base64 or Data URL:</Text>
            <TextArea
              value={state.fileDecodeInput}
              onChange={(e) => state.handleDecodeInputChange(e.target.value)}
              placeholder="Paste data:image/png;base64,... or raw base64 string here..."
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
                Image Live Preview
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
                message="Binary Data Detected"
                description="Click 'Download File' above to save the binary payload to your computer."
              />
            )
          )}
        </Card>
      </Col>
    </Row>
  )
}
