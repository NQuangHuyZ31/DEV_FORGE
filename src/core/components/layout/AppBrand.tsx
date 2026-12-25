import React from 'react'
import { Link } from 'react-router-dom'
import { Space, Tag } from 'antd'
import { CodeOutlined } from '@ant-design/icons'

export const AppBrand: React.FC = () => (
  <Link to="/" className="no-underline inline-flex items-center min-w-0">
    <Space align="center" size="small" className="min-w-0">
    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] bg-gradient-to-br from-[#1677ff] to-[#722ed1] flex items-center justify-center shadow-md shadow-blue-500/30 shrink-0">
      <CodeOutlined className="text-lg sm:text-xl !text-white" />
    </div>
    <div className="flex flex-col justify-center leading-normal min-w-0">
      <div className="flex items-center gap-2 leading-none min-w-0">
        <span className="text-base sm:text-lg font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
          DevForge
        </span>
        <Tag
          color="blue"
          variant="filled"
          className="!hidden sm:!inline-flex !text-[11px] !px-1.5 !font-semibold !m-0 !leading-[18px] shrink-0"
        >
          {__APP_VERSION__}
        </Tag>
      </div>
      <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 whitespace-nowrap">
        Developer Utilities &amp; API Cockpit
      </div>
    </div>
  </Space>
  </Link>
)
