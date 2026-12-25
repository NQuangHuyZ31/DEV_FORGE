import React from 'react'
import { Alert, type AlertProps } from 'antd'

export interface AuthRequiredAlertProps {
  title: React.ReactNode
  description?: React.ReactNode
  type?: AlertProps['type']
  action?: React.ReactNode
  className?: string
}

export const AuthRequiredAlert: React.FC<AuthRequiredAlertProps> = ({
  title,
  description,
  type = 'info',
  action,
  className,
}) => (
  <Alert
    type={type}
    showIcon
    title={title}
    description={description}
    action={action}
    className={className}
  />
)
