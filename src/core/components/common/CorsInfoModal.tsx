import React from 'react'
import { Modal, Typography, Alert, Divider, Space, Tag } from 'antd'
import { InfoCircleOutlined, SafetyCertificateOutlined, ApiOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Title, Paragraph, Text } = Typography

interface CorsInfoModalProps {
  open: boolean
  onClose: () => void
}

export const CorsInfoModal: React.FC<CorsInfoModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation()
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title={
        <Space>
          <SafetyCertificateOutlined style={{ color: '#1677ff', fontSize: 20 }} />
          <span>{t('corsModal.title')}</span>
        </Space>
      }
      width={680}
    >
      <Paragraph style={{ marginTop: 12 }}>{t('corsModal.intro')}</Paragraph>

      <Alert
        type="info"
        showIcon
        icon={<InfoCircleOutlined />}
        title={t('corsModal.whatIsTitle')}
        description={t('corsModal.whatIsDesc')}
        style={{ marginBottom: 16 }}
      />

      <Title level={5}>{t('corsModal.whyFailTitle')}</Title>
      <Paragraph>{t('corsModal.whyFailIntro')}</Paragraph>
      <ul>
        <li>{t('corsModal.whyFail1')}</li>
        <li>{t('corsModal.whyFail2')}</li>
        <li>{t('corsModal.whyFail3')}</li>
      </ul>

      <Divider />

      <Title level={5}>
        <ApiOutlined /> {t('corsModal.practicesTitle')}
      </Title>
      <Paragraph>{t('corsModal.practicesIntro')}</Paragraph>
      <Space orientation="vertical" style={{ width: '100%' }}>
        <div>
          <Tag color="cyan">{t('corsModal.practice1Tag')}</Tag>
          <Text>{t('corsModal.practice1Desc')}</Text>
        </div>
        <div>
          <Tag color="purple">{t('corsModal.practice2Tag')}</Tag>
          <Text>{t('corsModal.practice2Desc')}</Text>
        </div>
        <div>
          <Tag color="orange">{t('corsModal.practice3Tag')}</Tag>
          <Text>{t('corsModal.practice3Desc')}</Text>
        </div>
      </Space>
    </Modal>
  )
}
