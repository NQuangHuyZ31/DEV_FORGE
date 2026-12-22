import React, { useRef, useState } from 'react'
import { Button, Input, Modal, Space, Tabs, message } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { compressImageToDataUrl, isValidImageUrl } from '../utils/docxIo'

export interface DocImageModalProps {
  open: boolean
  onClose: () => void
  onInsert: (src: string, alt?: string) => void
}

export const DocImageModal: React.FC<DocImageModalProps> = ({ open, onClose, onInsert }) => {
  const { t } = useTranslation()
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)

  const handleInsertUrl = () => {
    const trimmed = imageUrl.trim()
    if (!isValidImageUrl(trimmed)) {
      message.warning(t('notesDoc.invalidImageUrl'))
      return
    }
    onInsert(trimmed)
    setImageUrl('')
    onClose()
  }

  const handleUploadFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      message.warning(t('notesDoc.invalidImageFile'))
      return
    }
    setUploadingImage(true)
    try {
      const dataUrl = await compressImageToDataUrl(file)
      onInsert(dataUrl, file.name)
      onClose()
    } catch {
      message.error(t('notesDoc.imageUploadError'))
    } finally {
      setUploadingImage(false)
    }
  }

  return (
    <Modal
      open={open}
      title={t('notesDoc.insertImage')}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
    >
      <Tabs
        items={[
          {
            key: 'url',
            label: t('notesDoc.imageUrlTab'),
            children: (
              <Space orientation="vertical" size="small" className="w-full">
                <Input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/image.png"
                  onPressEnter={handleInsertUrl}
                />
                <Button type="primary" onClick={handleInsertUrl}>
                  {t('notesDoc.insertBtn')}
                </Button>
              </Space>
            ),
          },
          {
            key: 'upload',
            label: t('notesDoc.imageUploadTab'),
            children: (
              <Space orientation="vertical" size="small" className="w-full">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleUploadFile(file)
                    e.target.value = ''
                  }}
                />
                <Button
                  icon={<UploadOutlined />}
                  loading={uploadingImage}
                  onClick={() => imageInputRef.current?.click()}
                >
                  {t('notesDoc.chooseImageBtn')}
                </Button>
                <div className="text-xs opacity-65">{t('notesDoc.imageCompressHint')}</div>
              </Space>
            ),
          },
        ]}
      />
    </Modal>
  )
}
