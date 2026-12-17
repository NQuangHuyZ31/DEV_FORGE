import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Result } from 'antd'
import { useTranslation } from 'react-i18next'

export const NotFoundPage: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <Result
        status="404"
        title="404"
        subTitle={t('layout.notFoundSubtitle')}
        extra={
          <Button type="primary" onClick={() => void navigate('/json-formatter', { replace: true })}>
            {t('layout.backToWorkspace')}
          </Button>
        }
      />
    </div>
  )
}
