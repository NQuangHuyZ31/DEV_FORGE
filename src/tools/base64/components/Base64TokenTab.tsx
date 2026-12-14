import React, { useEffect, useMemo, useState } from 'react'
import { Button, Segmented, Space } from 'antd'
import { encodeBasicAuth, inspectBasicAuth, inspectJwt } from '../utils/tokenInspector'
import { Base64BasicAuthPanel } from './Base64BasicAuthPanel'
import { Base64JwtPanel } from './Base64JwtPanel'

type TokenMode = 'jwt' | 'basic'
const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRldkZvcmdlIFVzZXIiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTk5OTk5OTk5OX0.signature'
const SAMPLE_BASIC = 'Authorization: Basic ZGV2Zm9yZ2U6c3VwZXItc2VjcmV0'

export interface Base64TokenTabProps {
  defaultToken?: string
  onRegisterExport?: (getter: () => { content: string; filename: string }) => void
}

export const Base64TokenTab: React.FC<Base64TokenTabProps> = ({ defaultToken, onRegisterExport }) => {
  const [mode, setMode] = useState<TokenMode>(() =>
    defaultToken?.trim().toLowerCase().includes('basic ') ? 'basic' : 'jwt',
  )
  const [jwtInput, setJwtInput] = useState<string>(defaultToken ?? SAMPLE_JWT)
  const [basicInput, setBasicInput] = useState<string>(defaultToken ?? SAMPLE_BASIC)
  const [username, setUsername] = useState<string>('devforge')
  const [password, setPassword] = useState<string>('super-secret')

  const jwtResult = useMemo(() => inspectJwt(jwtInput), [jwtInput])
  const basicDecodeResult = useMemo(() => inspectBasicAuth(basicInput), [basicInput])
  const basicEncodeResult = useMemo(() => encodeBasicAuth(username, password), [username, password])

  useEffect(() => {
    onRegisterExport?.(() =>
      mode === 'jwt'
        ? {
            content: jwtResult.success
              ? JSON.stringify({ header: jwtResult.header, payload: jwtResult.payload }, null, 2)
              : jwtInput,
            filename: 'jwt-decoded.json',
          }
        : {
            content: basicDecodeResult.success
              ? JSON.stringify({ username: basicDecodeResult.username, password: basicDecodeResult.password }, null, 2)
              : basicInput,
            filename: 'basic-auth.json',
          },
    )
  }, [basicDecodeResult, basicInput, jwtInput, jwtResult, mode, onRegisterExport])

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space wrap>
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as TokenMode)}
          options={[
            { label: 'JWT Inspector', value: 'jwt' },
            { label: 'Basic Auth (user:pass)', value: 'basic' },
          ]}
        />
        {mode === 'jwt' ? (
          <Button size="small" onClick={() => setJwtInput(SAMPLE_JWT)}>Load Sample JWT</Button>
        ) : (
          <Button size="small" onClick={() => setBasicInput(SAMPLE_BASIC)}>Load Sample Basic Auth</Button>
        )}
      </Space>

      {mode === 'jwt' ? (
        <Base64JwtPanel jwtInput={jwtInput} onJwtInputChange={setJwtInput} jwtResult={jwtResult} />
      ) : (
        <Base64BasicAuthPanel
          basicInput={basicInput}
          onBasicInputChange={setBasicInput}
          basicDecodeResult={basicDecodeResult}
          username={username}
          onUsernameChange={setUsername}
          password={password}
          onPasswordChange={setPassword}
          basicEncodeResult={basicEncodeResult}
        />
      )}
    </Space>
  )
}
