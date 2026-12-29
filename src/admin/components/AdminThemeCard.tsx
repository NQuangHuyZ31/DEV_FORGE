import React, { useEffect } from 'react'
import { Button, Card, Col, Form, Row, Select, Switch, Tag, message } from 'antd'
import { SaveOutlined, SkinOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { THEME_PRESETS } from '@/core/configs/themePresets'
import type { GlobalThemeSettings, WebsiteThemeId } from '@/core/types/theme'

interface Props {
  globalTheme: GlobalThemeSettings
  saving: boolean
  onSaveGlobal: (next: GlobalThemeSettings) => Promise<GlobalThemeSettings>
}

export const AdminThemeCard: React.FC<Props> = ({ globalTheme, saving, onSaveGlobal }) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<GlobalThemeSettings>()

  useEffect(() => {
    form.setFieldsValue(globalTheme)
  }, [globalTheme, form])

  const handleFinish = async (vals: GlobalThemeSettings) => {
    try {
      await onSaveGlobal({
        ...vals,
        custom_config: globalTheme.custom_config ?? null,
      })
      void message.success(t('theme.applySuccess'))
    } catch {
      void message.error(t('theme.applyError'))
    }
  }

  return (
    <Card
      size="small"
      title={
        <span>
          <SkinOutlined className="mr-2" />
          {t('admin.globalThemeTitle')}
        </span>
      }
    >
      <Form form={form} layout="vertical" onFinish={(v) => void handleFinish(v)}>
        <Form.Item name="active_theme" label={t('admin.themePresetLabel')} rules={[{ required: true }]}>
          <Select<WebsiteThemeId>
            options={Object.values(THEME_PRESETS).map((preset) => ({
              value: preset.id,
              label: (
                <span className="flex items-center justify-between gap-2">
                  <span>{preset.label}</span>
                  <Tag color={preset.primaryColor} className="!m-0">{preset.badge}</Tag>
                </span>
              ),
            }))}
          />
        </Form.Item>
        <Row gutter={[12, 0]}>
          <Col xs={12}>
            <Form.Item name="effects_enabled" label={t('theme.enableEffects')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item name="click_burst" label={t('theme.effects.clickBurst')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item name="click_ripple" label={t('theme.effects.clickRipple')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item name="cursor_trail" label={t('theme.effects.cursorTrail')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item name="card_spotlight" label={t('theme.effects.cardSpotlight')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item name="ambient_particles" label={t('theme.effects.ambientParticles')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
        </Row>
        <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>
          {t('theme.applyGlobal')}
        </Button>
      </Form>
    </Card>
  )
}
