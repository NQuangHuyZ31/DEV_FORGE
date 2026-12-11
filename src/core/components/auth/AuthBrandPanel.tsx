import React from 'react'
import { Space, Tag, Typography, theme } from 'antd'
import { CodeOutlined, GoogleOutlined, LockOutlined, SafetyCertificateOutlined } from '@ant-design/icons'

const { Title, Text } = Typography

const HIGHLIGHTS = [
  {
    icon: <SafetyCertificateOutlined />,
    title: 'JWT + Two-Factor Auth',
    desc: 'Hardened session security with TOTP & recovery codes.',
  },
  {
    icon: <GoogleOutlined />,
    title: 'One-Click Google OAuth',
    desc: 'Seamless sign-in with instant token handoff.',
  },
  {
    icon: <LockOutlined />,
    title: 'In-Browser Privacy First',
    desc: 'Developer utilities run locally without leaking payloads.',
  },
]

export const AuthBrandPanel: React.FC = () => {
  const { token } = theme.useToken()

  return (
    <div
      className="auth-brand-panel hidden lg:flex flex-col justify-between p-8 relative overflow-hidden"
      style={{
        background: `linear-gradient(145deg, ${token.colorPrimary}1a 0%, ${token.colorBgElevated} 55%, ${token.colorPrimary}14 100%)`,
        borderRight: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <div
        className="auth-orb auth-orb-primary"
        style={{ background: `${token.colorPrimary}33` }}
      />
      <div
        className="auth-orb auth-orb-secondary"
        style={{ background: `${token.colorInfo}2b` }}
      />

      <div className="relative z-10">
        <Space align="center" className="mb-6">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm"
            style={{
              background: `linear-gradient(135deg, ${token.colorPrimary}, ${token.colorInfo})`,
              color: '#fff',
            }}
          >
            <CodeOutlined />
          </div>
          <div>
            <Text strong className="text-base block leading-tight">
              DevForge
            </Text>
            <Tag color="blue" className="!m-0 !mt-0.5 text-[11px]">
              Developer Cockpit
            </Tag>
          </div>
        </Space>

        <Title level={3} className="!mt-2 !mb-3 leading-snug">
          Build, inspect &amp; ship faster from one unified workspace.
        </Title>
        <Text type="secondary" className="text-sm leading-relaxed block">
          Access your REST API cockpit, JSON Studio, and cryptographic utilities with synced account security.
        </Text>
      </div>

      <div className="relative z-10 flex flex-col gap-3 mt-8">
        {HIGHLIGHTS.map((item, index) => (
          <div
            key={item.title}
            className="auth-feature-item flex items-start gap-3 p-3 rounded-xl transition-all duration-300"
            style={{
              background: `${token.colorBgContainer}cc`,
              border: `1px solid ${token.colorBorderSecondary}`,
              animationDelay: `${index * 110}ms`,
            }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm"
              style={{
                background: `${token.colorPrimary}1a`,
                color: token.colorPrimary,
              }}
            >
              {item.icon}
            </div>
            <div>
              <Text strong className="block text-[13px]">
                {item.title}
              </Text>
              <Text type="secondary" className="text-xs">
                {item.desc}
              </Text>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
