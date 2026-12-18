import React from 'react'
import { Typography, Upload } from 'antd'
import { InboxOutlined } from '@ant-design/icons'

const { Text } = Typography

export interface ImageDropzoneProps {
  multiple?: boolean
  hint?: string
  onFilesSelected: (files: File[]) => void
}

export const ImageDropzone: React.FC<ImageDropzoneProps> = ({
  multiple = false,
  hint = 'PNG, JPEG, WebP, GIF, or SVG — processed 100% locally in your browser',
  onFilesSelected,
}) => (
  <Upload.Dragger
    accept="image/*"
    multiple={multiple}
    showUploadList={false}
    beforeUpload={(file, fileList) => {
      if (fileList.length > 0 && file !== fileList[fileList.length - 1]) {
        return false
      }
      const files = multiple ? fileList : [fileList[0]]
      const valid = files.filter(Boolean)
      if (valid.length > 0) onFilesSelected(valid)
      return false
    }}
  >
    <p className="ant-upload-drag-icon">
      <InboxOutlined />
    </p>
    <p className="ant-upload-text">Click or drag image{multiple ? 's' : ''} here</p>
    <Text type="secondary" className="text-xs">{hint}</Text>
  </Upload.Dragger>
)
