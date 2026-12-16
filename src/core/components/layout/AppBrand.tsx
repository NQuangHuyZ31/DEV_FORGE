import React from 'react'
import { Space, Tag } from 'antd'
import { CodeOutlined } from '@ant-design/icons'

export const AppBrand: React.FC = () => (
  <Space align="center" size="small">
    <div className="w-9 h-9 rounded-[10px] bg-gradient-to-br from-[#1677ff] to-[#722ed1] flex items-center justify-center shadow-md shadow-blue-500/30 shrink-0">
      <CodeOutlined className="text-xl !text-white" />
    </div>
    <div className="flex flex-col justify-center leading-normal min-w-0">
      <div className="flex items-center gap-2 leading-none">
        <span className="text-lg font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
          DevForge
        </span>
        <Tag
          color="blue"
          bordered={false}
          className="!text-[11px] !px-1.5 !font-semibold !m-0 !leading-[18px]"
        >
          {__APP_VERSION__}
        </Tag>
      </div>
      <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 whitespace-nowrap">
        Developer Utilities &amp; API Cockpit
      </div>
    </div>
  </Space>
)
