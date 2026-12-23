import React from 'react'
import { Button, Form, Input, Space, Typography } from 'antd'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

const { Text } = Typography

export const DeployEnvFields: React.FC = () => {
  const { t } = useTranslation()

  return (
    <div className="mb-2">
      <Text className="text-xs block mb-1">{t('deployHub.deployRepo.envLabel')}</Text>
      <Form.List name="env_vars">
        {(fields, { add, remove }) => (
          <Space orientation="vertical" size="small" className="w-full">
            {fields.map(({ key, name, ...restField }) => (
              <div key={key} className="flex items-center gap-2">
                <Form.Item
                  {...restField}
                  name={[name, 'key']}
                  className="!mb-0 flex-1"
                  rules={[{ required: true, pattern: /^[A-Za-z_][A-Za-z0-9_]*$/, message: t('deployHub.deployRepo.envKeyInvalid') }]}
                >
                  <Input size="small" placeholder="VITE_API_URL" />
                </Form.Item>
                <Form.Item {...restField} name={[name, 'value']} className="!mb-0 flex-1" rules={[{ required: true }]}>
                  <Input.Password size="small" autoComplete="new-password" data-lpignore="true" placeholder="value" />
                </Form.Item>
                <Button size="small" type="text" danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} />
              </div>
            ))}
            <Button size="small" type="dashed" icon={<PlusOutlined />} onClick={() => add()}>
              {t('deployHub.deployRepo.addEnvBtn')}
            </Button>
          </Space>
        )}
      </Form.List>
    </div>
  )
}
