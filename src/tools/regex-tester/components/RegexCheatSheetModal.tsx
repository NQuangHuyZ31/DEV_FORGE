import React from 'react'
import { Modal, Space, Table, Typography } from 'antd'
import { BookOutlined } from '@ant-design/icons'
import { REGEX_CHEAT_SHEET_DATA } from '../configs/cheatSheet'

const { Text } = Typography

interface RegexCheatSheetModalProps {
  open: boolean
  onCancel: () => void
}

export const RegexCheatSheetModal: React.FC<RegexCheatSheetModalProps> = ({
  open,
  onCancel,
}) => {
  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      title={
        <Space>
          <BookOutlined style={{ color: '#1677ff' }} />
          <span>Regex Syntax Cheat Sheet</span>
        </Space>
      }
      width={700}
    >
      <Table
        dataSource={REGEX_CHEAT_SHEET_DATA}
        rowKey="token"
        size="small"
        pagination={false}
        columns={[
          {
            title: 'Ký hiệu',
            dataIndex: 'token',
            width: 120,
            render: (token: string) => <Text code strong>{token}</Text>,
          },
          {
            title: 'Ý nghĩa / Mô tả',
            dataIndex: 'description',
          },
          {
            title: 'Ví dụ',
            dataIndex: 'example',
            render: (ex: string) => <Text type="secondary" style={{ fontSize: 12 }}>{ex}</Text>,
          },
        ]}
      />
    </Modal>
  )
}
