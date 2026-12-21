import React from 'react'
import { Alert } from 'antd'

export interface AuthRequiredAlertProps {
  title: React.ReactNode
  description?: React.ReactNode
  className?: string
}

export const AuthRequiredAlert: React.FC<AuthRequiredAlertProps> = ({
  title,
  description,
  className,
}) => (
  <Alert
    type="info"
    showIcon
    title={title}
    description={description}
    className={className}
  />
)
