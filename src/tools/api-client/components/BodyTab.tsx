import React from 'react'
import { Space, Typography, Radio, Button, Alert, Empty } from 'antd'
import { CodeOutlined, WarningOutlined } from '@ant-design/icons'
import type { BodyType, HttpMethod } from '@/core/types/http'
import { formatJson } from '@/core/utils/json'
import { CodeEditor } from '@/core/components/common/CodeEditor'

const { Text } = Typography

interface BodyTabProps {
  method: HttpMethod
  bodyType: BodyType
  onBodyTypeChange: (type: BodyType) => void
  bodyContent: string
  onBodyContentChange: (content: string) => void
}

export const BodyTab: React.FC<BodyTabProps> = ({
  method,
  bodyType,
  onBodyTypeChange,
  bodyContent,
  onBodyContentChange,
}) => {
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
          <Text strong>Body Type:</Text>
          <Radio.Group
            value={bodyType}
            onChange={(e) => onBodyTypeChange(e.target.value as BodyType)}
            className="flex flex-wrap gap-y-2"
          >
            <Radio.Button value="none">none</Radio.Button>
            <Radio.Button value="json">JSON (application/json)</Radio.Button>
            <Radio.Button value="text">Raw Text (text/plain)</Radio.Button>
          </Radio.Group>

          {bodyType === 'json' && (
            <Button size="small" icon={<CodeOutlined />} onClick={handleFormatBody}>
              Beautify JSON
            </Button>
          )}
        </Space>
      </div>

      {method === 'GET' && bodyType !== 'none' && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          message="HTTP GET with Body"
          description="Standard HTTP GET requests do not convey body payloads. DevForge will omit the body for GET requests according to standard fetch specifications."
          className="!mb-3"
        />
      )}

      {bodyType === 'none' ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="This request does not have a body" />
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
              : 'Enter raw request body payload...'
          }
        />
      )}
    </div>
  )
}
