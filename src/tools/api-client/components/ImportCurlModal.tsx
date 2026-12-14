import React, { useState } from 'react'
import { Input, Modal, Space, Typography } from 'antd'
import { CodeOutlined } from '@ant-design/icons'

const { Paragraph } = Typography

export interface ImportCurlModalProps {
  open: boolean
  onCancel: () => void
  onImport: (curlCommand: string) => void
}

export const ImportCurlModal: React.FC<ImportCurlModalProps> = ({ open, onCancel, onImport }) => {
  const [curlText, setCurlText] = useState('')

  const handleOk = () => {
    if (!curlText.trim()) return
    onImport(curlText)
    setCurlText('')
  }

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText="Import Request"
      cancelText="Cancel"
      okButtonProps={{ disabled: !curlText.trim() }}
      width={600}
      title={
        <Space>
          <CodeOutlined />
          <span>Import from cURL</span>
        </Space>
      }
    >
      <Paragraph type="secondary">
        Paste a cURL command below to populate method, URL, headers, and request body.
      </Paragraph>
      <Input.TextArea
        rows={6}
        value={curlText}
        onChange={(e) => setCurlText(e.target.value)}
        placeholder={"curl -X POST 'https://api.example.com/items' \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"name\":\"DevForge\"}'"}
        className="monospace-editor"
      />
    </Modal>
  )
}
