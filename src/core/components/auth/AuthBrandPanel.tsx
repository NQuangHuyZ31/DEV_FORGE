import React from 'react'
import { Space, Tag, Typography, theme } from 'antd'
import { CodeOutlined, GoogleOutlined, LockOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { motion } from 'framer-motion'

const { Title, Text } = Typography

const HIGHLIGHTS = [
  {
    icon: <SafetyCertificateOutlined />,
    title: 'Two-Step Account Protection',
    desc: 'Extra verification and recovery codes to keep your account safe.',
  },
  {
    icon: <GoogleOutlined />,
    title: 'Fast Google Sign-In',
    desc: 'Sign in quickly using your existing Google account.',
  },
  {
    icon: <LockOutlined />,
    title: 'Privacy-First Utilities',
    desc: 'Core utilities run locally without sending your payloads.',
  },
]

export const AuthBrandPanel: React.FC = () => {
  const { token } = theme.useToken()

  return (
    <div
      className="hidden lg:flex flex-col justify-between h-full p-8 relative overflow-hidden"
      style={{
        background: `linear-gradient(155deg, ${token.colorPrimary}22 0%, ${token.colorBgElevated} 52%, #722ed11f 100%)`,
        borderRight: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <motion.div
        aria-hidden
        animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full blur-2xl"
        style={{ background: `${token.colorPrimary}44` }}
      />

      <div className="relative z-10">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-medium mb-5 border border-emerald-500/30 bg-emerald-500/10 text-emerald-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Privacy-First Workspace
        </div>

        <Space align="center" className="mb-5 flex">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1677ff] to-[#722ed1] flex items-center justify-center text-lg shadow-md shadow-blue-500/30 text-white">
            <CodeOutlined />
          </div>
          <div>
            <Text strong className="text-base block leading-tight">
              DevForge
            </Text>
            <Tag color="blue" bordered={false} className="!m-0 !mt-0.5 text-[11px]">
              Developer Cockpit
            </Tag>
          </div>
        </Space>

        <Title level={3} className="!mt-1 !mb-3 leading-snug">
          Build, inspect &amp; ship faster from one unified workspace.
        </Title>
        <Text type="secondary" className="text-sm leading-relaxed block">
          Save API collections, sync folders, and unlock protected workspace tools with unified account security.
        </Text>
      </div>

      <div className="relative z-10 flex flex-col gap-3 mt-8">
        {HIGHLIGHTS.map((item, index) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + index * 0.1, duration: 0.35 }}
            whileHover={{ y: -2, scale: 1.01 }}
            className="flex items-start gap-3 p-3 rounded-xl cursor-default transition-shadow hover:shadow-md"
            style={{
              background: `${token.colorBgContainer}cc`,
              border: `1px solid ${token.colorBorderSecondary}`,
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
          </motion.div>
        ))}
      </div>
    </div>
  )
}
