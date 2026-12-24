import React, { useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, Empty, Input, List, Popconfirm, Row, Select, Space, Switch, Tag, Typography, message } from 'antd'
import { ClearOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '@/core/store/hooks'
import { webhookApi } from '../services/webhookApi'
import { loadIntoSender, selectEndpoint, selectRequest, selectWebhookStudio, setAutoRefresh } from '../store/webhookSlice'
import {
  clearRequestsThunk,
  createEndpointThunk,
  deleteEndpointThunk,
  deleteRequestThunk,
  fetchEndpointsThunk,
  fetchRequestsThunk,
  rotateEndpointThunk,
  updateMockThunk,
} from '../store/webhookThunks'
import type { MockResponsePayload, WebhookRequestItem } from '../types/webhook'
import { detectSignatureFromHeaders } from '../utils/hmacSigner'
import { EndpointBar } from './EndpointBar'
import { MockResponseModal } from './MockResponseModal'
import { RequestDetailPanel } from './RequestDetailPanel'

const { Text } = Typography
const METHOD_FILTERS = ['ALL', 'POST', 'GET', 'PUT', 'PATCH', 'DELETE'].map((m) => ({ value: m, label: m }))

export const InspectorPanel: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { endpoints, selectedEndpointId, requests, selectedRequestId, loadingEndpoints, loadingRequests, autoRefresh } =
    useAppSelector(selectWebhookStudio)

  const [mockOpen, setMockOpen] = useState(false)
  const [savingMock, setSavingMock] = useState(false)
  const [methodFilter, setMethodFilter] = useState('ALL')
  const [searchText, setSearchText] = useState('')

  const selectedEndpoint = endpoints.find((e) => e.id === selectedEndpointId) ?? null
  const filteredRequests = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    return requests.filter((r) => {
      if (methodFilter !== 'ALL' && r.method !== methodFilter) return false
      if (!q) return true
      return r.body.toLowerCase().includes(q) || (r.ip_address ?? '').includes(q) || JSON.stringify(r.headers).toLowerCase().includes(q)
    })
  }, [requests, methodFilter, searchText])
  const selectedRequest = filteredRequests.find((r) => r.id === selectedRequestId) ?? filteredRequests[0] ?? null

  useEffect(() => { void dispatch(fetchEndpointsThunk()) }, [dispatch])
  useEffect(() => {
    if (!selectedEndpointId) return
    void dispatch(fetchRequestsThunk(selectedEndpointId))
    if (!autoRefresh) return
    const timer = window.setInterval(() => void dispatch(fetchRequestsThunk(selectedEndpointId)), 5000)
    return () => window.clearInterval(timer)
  }, [dispatch, selectedEndpointId, autoRefresh])

  const handleSaveMock = async (payload: MockResponsePayload) => {
    setSavingMock(true)
    try {
      await dispatch(updateMockThunk(payload)).unwrap()
      setMockOpen(false)
      message.success(t('webhookStudio.mockSaved'))
    } catch (err) {
      message.error(typeof err === 'string' ? err : t('webhookStudio.actionError'))
    } finally { setSavingMock(false) }
  }

  const handleTestPing = async (url: string) => {
    await webhookApi.sendOutboundWebhook(url, 'POST', { 'Content-Type': 'application/json' }, JSON.stringify({ event: 'webhook.test', timestamp: new Date().toISOString() }, null, 2))
    message.success(t('webhookStudio.testSent'))
    if (selectedEndpointId) void dispatch(fetchRequestsThunk(selectedEndpointId))
  }

  const handleVerifyInSender = (req: WebhookRequestItem) => {
    const detected = detectSignatureFromHeaders(req.headers)
    dispatch(loadIntoSender({ preset: detected.preset, payload: req.body, receivedSignature: detected.receivedSignature }))
    void navigate('/webhook-studio/sender')
  }

  return (
    <Space orientation="vertical" size="middle" className="w-full">
      <EndpointBar
        endpoints={endpoints} selected={selectedEndpoint} loading={loadingEndpoints}
        onSelect={(id) => dispatch(selectEndpoint(id))}
        onCreate={async (name) => { await dispatch(createEndpointThunk(name)).unwrap(); message.success(t('webhookStudio.endpointCreated')) }}
        onRotate={async (id) => { await dispatch(rotateEndpointThunk(id)).unwrap(); message.success(t('webhookStudio.urlRotated')) }}
        onDelete={async (id) => { await dispatch(deleteEndpointThunk(id)).unwrap(); message.success(t('webhookStudio.endpointDeleted')) }}
        onTestPing={handleTestPing} onOpenMock={() => setMockOpen(true)}
      />

      {selectedEndpoint && (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={8}>
            <Card
              size="small" title={t('webhookStudio.requestsTitle', { count: filteredRequests.length })}
              extra={
                <Space size={4}>
                  <Switch size="small" checked={autoRefresh} onChange={(v) => dispatch(setAutoRefresh(v))} />
                  <Text type="secondary" className="text-xs">5s</Text>
                  <Button size="small" icon={<ReloadOutlined />} loading={loadingRequests} onClick={() => void dispatch(fetchRequestsThunk(selectedEndpoint.id))} />
                  <Popconfirm title={t('webhookStudio.clearConfirm')} onConfirm={() => void dispatch(clearRequestsThunk(selectedEndpoint.id))} okText={t('common.confirm')} cancelText={t('common.cancel')}>
                    <Button size="small" icon={<ClearOutlined />} disabled={requests.length === 0} />
                  </Popconfirm>
                </Space>
              }
            >
              <div className="flex gap-1.5 mb-2">
                <Select size="small" style={{ width: 92 }} value={methodFilter} onChange={setMethodFilter} options={METHOD_FILTERS} />
                <Input size="small" allowClear prefix={<SearchOutlined />} placeholder={t('webhookStudio.searchPlaceholder')} value={searchText} onChange={(e) => setSearchText(e.target.value)} />
              </div>
              {filteredRequests.length === 0 ? <Empty description={t('webhookStudio.noRequests')} /> : (
                <List
                  size="small" className="max-h-96 overflow-auto" dataSource={filteredRequests}
                  renderItem={(item) => (
                    <List.Item onClick={() => dispatch(selectRequest(item.id))} className={`cursor-pointer rounded px-2 ${item.id === selectedRequest?.id ? 'bg-blue-500/10' : ''}`}>
                      <div className="flex items-center justify-between w-full gap-2">
                        <Space size={6}><Tag color={item.method === 'POST' ? 'green' : 'blue'} className="!m-0">{item.method}</Tag><Text className="text-xs font-mono">#{item.id}</Text></Space>
                        <Text type="secondary" className="text-xs">{item.received_at ? new Date(item.received_at).toLocaleTimeString() : ''}</Text>
                      </div>
                    </List.Item>
                  )}
                />
              )}
            </Card>
          </Col>
          <Col xs={24} lg={16}>
            <Card size="small" title={t('webhookStudio.detailTitle')}>
              <RequestDetailPanel
                endpointUrl={selectedEndpoint.url} request={selectedRequest}
                onDeleteRequest={async (reqId) => { await dispatch(deleteRequestThunk({ endpointId: selectedEndpoint.id, requestId: reqId })).unwrap(); message.success(t('webhookStudio.requestDeleted')) }}
                onVerifyInSender={handleVerifyInSender}
              />
            </Card>
          </Col>
        </Row>
      )}

      {selectedEndpoint && (
        <MockResponseModal key={`${selectedEndpoint.id}-${mockOpen}`} open={mockOpen} endpoint={selectedEndpoint} saving={savingMock} onCancel={() => setMockOpen(false)} onSave={handleSaveMock} />
      )}
    </Space>
  )
}
