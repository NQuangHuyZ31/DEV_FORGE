import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Result } from 'antd'

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <Result
        status="404"
        title="404"
        subTitle="Sorry, the page you visited does not exist."
        extra={
          <Button type="primary" onClick={() => void navigate('/json-formatter', { replace: true })}>
            Back to Workspace
          </Button>
        }
      />
    </div>
  )
}
