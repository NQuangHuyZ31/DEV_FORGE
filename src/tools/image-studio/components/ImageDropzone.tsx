import React from 'react'
import { Typography, Upload } from 'antd'
import { InboxOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Text } = Typography

export interface ImageDropzoneProps {
  multiple?: boolean
  hint?: string
  onFilesSelected: (files: File[]) => void
}

export const ImageDropzone: React.FC<ImageDropzoneProps> = ({
  multiple = false,
  hint,
  onFilesSelected,
}) => {
  const { t } = useTranslation()

  return (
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
      <p className="ant-upload-text">
        {multiple ? t('imageStudio.dropzoneTitleMultiple') : t('imageStudio.dropzoneTitle')}
      </p>
      <Text type="secondary" className="text-xs">{hint ?? t('imageStudio.dropzoneHint')}</Text>
    </Upload.Dragger>
  )
}
