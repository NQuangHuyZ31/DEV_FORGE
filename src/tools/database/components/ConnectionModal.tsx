import React, { useEffect, useState } from 'react'
import { Button, Col, Form, Input, InputNumber, Modal, Row, Select, Space, message } from 'antd'
import { ThunderboltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { databaseApi } from '../services/databaseApi'
import type { DbConnectionItem, SaveDbConnectionPayload } from '../types/database'

export interface ConnectionModalProps {
  open: boolean
  editing: DbConnectionItem | null
  onClose: () => void
  onSaved: () => Promise<void>
}

export const ConnectionModal: React.FC<ConnectionModalProps> = ({ open, editing, onClose, onSaved }) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<SaveDbConnectionPayload>()
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    if (!open) return
    form.setFieldsValue(
      editing
        ? { ...editing, password: '' }
        : { name: '', driver: 'mysql', host: '', port: 3306, database_name: '', username: '', password: '', ssl_mode: 'prefer' },
    )
  }, [open, editing, form])

  const handleTest = async () => {
    const vals = form.getFieldsValue()
    setTesting(true)
    try {
      const payload = editing && !vals.password ? { connection_id: editing.id } : vals
      const res = await databaseApi.testConnection(payload)
      message.success(t('dbStudio.testSuccess', { ms: res.latency_ms, version: res.server_version }))
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('dbStudio.testError')))
    } finally { setTesting(false) }
  }

  const handleSave = async (vals: SaveDbConnectionPayload) => {
    setSaving(true)
    try {
      await databaseApi.saveConnection({ ...vals, id: editing?.id })
      message.success(t('dbStudio.saveSuccess'))
      onClose()
      await onSaved()
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('dbStudio.saveError')))
    } finally { setSaving(false) }
  }

  return (
    <Modal
      open={open}
      title={editing ? t('dbStudio.editConnTitle') : t('dbStudio.addConnTitle')}
      onCancel={onClose}
      footer={
        <div className="flex justify-between items-center flex-wrap gap-2">
          <Button icon={<ThunderboltOutlined />} loading={testing} onClick={() => void handleTest()}>
            {t('dbStudio.testBtn')}
          </Button>
          <Space>
            <Button onClick={onClose}>{t('common.cancel')}</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>{t('common.save')}</Button>
          </Space>
        </div>
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={(v) => void handleSave(v)}>
        <Row gutter={12}>
          <Col xs={24} sm={14}>
            <Form.Item name="name" label={t('dbStudio.connName')} rules={[{ required: true }]}><Input placeholder="Production Read Replica" /></Form.Item>
          </Col>
          <Col xs={24} sm={10}>
            <Form.Item name="driver" label={t('dbStudio.driver')} rules={[{ required: true }]}>
              <Select
                options={[{ value: 'mysql', label: 'MySQL / MariaDB' }, { value: 'pgsql', label: 'PostgreSQL' }]}
                onChange={(drv) => form.setFieldValue('port', drv === 'pgsql' ? 5432 : 3306)}
              />
            </Form.Item>
          </Col>
          <Col xs={16}>
            <Form.Item name="host" label={t('dbStudio.host')} rules={[{ required: true }]}><Input placeholder="db.example.com" /></Form.Item>
          </Col>
          <Col xs={8}>
            <Form.Item name="port" label={t('dbStudio.port')} rules={[{ required: true }]}><InputNumber min={1} max={65535} className="w-full" /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="database_name" label={t('dbStudio.database')} rules={[{ required: true }]}><Input placeholder="app_db" /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="ssl_mode" label="SSL Mode">
              <Select options={[{ value: 'disable', label: 'Disable' }, { value: 'prefer', label: 'Prefer' }, { value: 'require', label: 'Require' }]} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="username" label={t('dbStudio.username')} rules={[{ required: true }]}><Input name="db-connection-user" autoComplete="off" placeholder="readonly_user" /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="password" label={t('dbStudio.password')} extra={editing ? t('dbStudio.keepPasswordHint') : undefined}>
              <Input.Password name="db-connection-password" autoComplete="new-password" data-lpignore="true" placeholder="••••••••" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}
