import React from 'react'
import { Space, Typography, Radio, Button, Alert, Empty, Upload, Tag } from 'antd'
import { CodeOutlined, DeleteOutlined, UploadOutlined, WarningOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import type { BodyType, FormDataItem, HttpMethod } from '@/core/types/http'
import { formatJson } from '@/core/utils/json'
import { CodeEditor } from '@/core/components/common/CodeEditor'
import { FormDataEditor } from './FormDataEditor'

const { Text } = Typography

interface BodyTabProps {
  method: HttpMethod
  bodyType: BodyType
  onBodyTypeChange: (type: BodyType) => void
  bodyContent: string
  onBodyContentChange: (content: string) => void
  formData?: FormDataItem[]
  onFormDataChange?: (items: FormDataItem[]) => void
  binaryFile?: File | null
  onBinaryFileChange?: (file: File | null) => void
}

export const BodyTab: React.FC<BodyTabProps> = ({
  method,
  bodyType,
  onBodyTypeChange,
  bodyContent,
  onBodyContentChange,
  formData = [],
  onFormDataChange,
  binaryFile = null,
  onBinaryFileChange,
}) => {
  const { t } = useTranslation()
  const handleFormatBody = () => {
    const res = formatJson(bodyContent, 2)
    if (res.success) {
      onBodyContentChange(res.result)
    }
  }

  return (
    <div>
      <div className="mb-3">
        <Space size="middle" wrap>
          <Text strong>{t('apiClient.bodyTypeLabel')}</Text>
          <Radio.Group
            value={bodyType}
            onChange={(e) => onBodyTypeChange(e.target.value as BodyType)}
            className="flex flex-wrap gap-y-2"
          >
            <Radio.Button value="none">{t('apiClient.bodyNone')}</Radio.Button>
            <Radio.Button value="json">{t('apiClient.bodyJson')}</Radio.Button>
            <Radio.Button value="text">{t('apiClient.bodyText')}</Radio.Button>
            <Radio.Button value="form-data">{t('apiClient.bodyFormData')}</Radio.Button>
            <Radio.Button value="binary">{t('apiClient.bodyBinary')}</Radio.Button>
          </Radio.Group>

          {bodyType === 'json' && (
            <Button size="small" icon={<CodeOutlined />} onClick={handleFormatBody}>
              {t('apiClient.beautifyJson')}
            </Button>
          )}
        </Space>
      </div>

      {method === 'GET' && bodyType !== 'none' && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          title={t('apiClient.getBodyWarningTitle')}
          description={t('apiClient.getBodyWarningDesc')}
          className="!mb-3"
        />
      )}

      {bodyType === 'none' ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('apiClient.noBody')} />
      ) : bodyType === 'form-data' ? (
        <FormDataEditor items={formData} onChange={onFormDataChange ?? (() => {})} />
      ) : bodyType === 'binary' ? (
        <Space orientation="vertical" style={{ width: '100%' }} size="middle">
          <Upload.Dragger
            multiple={false}
            beforeUpload={(file) => {
              onBinaryFileChange?.(file)
              return false
            }}
            showUploadList={false}
          >
            <p className="ant-upload-drag-icon"><UploadOutlined /></p>
            <p className="ant-upload-text">{t('apiClient.binaryDropHint')}</p>
            <p className="ant-upload-hint">{t('apiClient.binarySubHint')}</p>
          </Upload.Dragger>
          {binaryFile && (
            <Space wrap>
              <Tag color="blue">{binaryFile.name}</Tag>
              <Tag>{binaryFile.type || 'application/octet-stream'}</Tag>
              <Tag>{Math.max(1, Math.round(binaryFile.size / 1024))} KB</Tag>
              <Button size="small" danger icon={<DeleteOutlined />} onClick={() => onBinaryFileChange?.(null)}>
                {t('apiClient.removeFileBtn')}
              </Button>
            </Space>
          )}
        </Space>
      ) : (
        <CodeEditor
          value={bodyContent}
          onChange={onBodyContentChange}
          language={bodyType === 'json' ? 'json' : 'text'}
          enableJsonLint={bodyType === 'json'}
          height="260px"
          placeholder={
            bodyType === 'json'
              ? '{\n  "title": "foo",\n  "body": "bar",\n  "userId": 1\n}'
              : t('apiClient.rawBodyPlaceholder')
          }
        />
      )}
    </div>
  )
}
