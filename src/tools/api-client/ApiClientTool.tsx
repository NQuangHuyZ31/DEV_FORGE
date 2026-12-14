import React, { useState } from 'react'
import { Button, Card, Tabs, Tag } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { CorsInfoModal } from '@/core/components/common/CorsInfoModal'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import type { HttpRequest } from '@/core/types/http'
import { AuthTab } from './components/AuthTab'
import { BodyTab } from './components/BodyTab'
import { CodegenTab } from './components/CodegenTab'
import { CollectionsPanel } from './components/CollectionsPanel'
import { EnvironmentsPanel } from './components/EnvironmentsPanel'
import { HeadersTab } from './components/HeadersTab'
import { HistoryPanel } from './components/HistoryPanel'
import { ImportCurlModal } from './components/ImportCurlModal'
import { ParamsTab } from './components/ParamsTab'
import { RequestUrlBar } from './components/RequestUrlBar'
import { ResponseViewer } from './components/ResponseViewer'
import { SaveRequestModal } from './components/SaveRequestModal'
import { TestsTab } from './components/TestsTab'
import { useApiClient } from './hooks/useApiClient'
import { useCollections } from './hooks/useCollections'

type ApiSubView = 'workbench' | 'collections' | 'history' | 'environments'
function resolveSubView(pathname: string): ApiSubView {
  if (pathname.endsWith('/collections')) return 'collections'
  if (pathname.endsWith('/history')) return 'history'
  if (pathname.endsWith('/environments')) return 'environments'
  return 'workbench'
}

const VIEW_LABELS: Record<ApiSubView, string> = {
  workbench: 'Request Workbench', collections: 'Collections & Folders',
  history: 'History', environments: 'Environments',
}

interface ApiClientToolProps {
  initialRequest?: Partial<HttpRequest>
}

export const ApiClientTool: React.FC<ApiClientToolProps> = ({ initialRequest }) => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const activeView = resolveSubView(pathname)
  const cols = useCollections()
  const client = useApiClient(initialRequest, cols.envVars, cols.addHistoryItem)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const activeParamsCount = client.params.filter((p) => p.enabled && p.key).length
  const activeHeadersCount = client.headers.filter((h) => h.enabled && h.key).length

  return (
    <div className="tool-container">
      <ToolHeader
        title="REST API Client"
        description="Postman-style HTTP workbench with folders, saved requests, cURL import, history, and environments."
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{VIEW_LABELS[activeView]}</Tag>
            <Button icon={<InfoCircleOutlined />} onClick={() => client.setCorsModalOpen(true)}>CORS Guide</Button>
          </>
        }
      />

      {activeView === 'workbench' && (
        <>
          <RequestUrlBar
            method={client.method} onMethodChange={client.setMethod}
            url={client.url} onUrlChange={client.setUrl}
            loading={client.loading} onSend={() => client.handleSend()} onCancel={client.handleCancel}
            useProxy={client.useProxy} onUseProxyChange={client.setUseProxy}
            onOpenImportCurl={() => setImportModalOpen(true)} onOpenSaveModal={() => setSaveModalOpen(true)}
          />
          <Card style={{ marginBottom: 16 }}>
            <Tabs
              defaultActiveKey="params"
              items={[
                { key: 'params', label: `Params ${activeParamsCount ? `(${activeParamsCount})` : ''}`, children: <ParamsTab params={client.params} onParamsChange={client.setParams} /> },
                { key: 'headers', label: `Headers ${activeHeadersCount ? `(${activeHeadersCount})` : ''}`, children: <HeadersTab headers={client.headers} onHeadersChange={client.setHeaders} /> },
                { key: 'body', label: 'Body', children: <BodyTab method={client.method} bodyType={client.bodyType} onBodyTypeChange={client.setBodyType} bodyContent={client.bodyContent} onBodyContentChange={client.setBodyContent} /> },
                { key: 'auth', label: `Auth ${client.authType !== 'none' ? '(Active)' : ''}`, children: <AuthTab authType={client.authType} onAuthTypeChange={client.setAuthType} bearerToken={client.bearerToken} onBearerTokenChange={client.setBearerToken} apiKeyName={client.apiKeyName} onApiKeyNameChange={client.setApiKeyName} apiKeyValue={client.apiKeyValue} onApiKeyValueChange={client.setApiKeyValue} apiKeyLocation={client.apiKeyLocation} onApiKeyLocationChange={client.setApiKeyLocation} /> },
                { key: 'codegen', label: 'Codegen', children: <CodegenTab request={client.currentRequest} /> },
                { key: 'tests', label: `Tests (${client.assertions.filter((a) => a.enabled).length})`, children: <TestsTab rules={client.assertions} onChange={client.setAssertions} /> },
              ]}
            />
          </Card>
          <ResponseViewer loading={client.loading} response={client.response} errorInfo={client.errorInfo} assertionResults={client.assertionResults} onOpenCorsGuide={() => client.setCorsModalOpen(true)} onRetryWithProxy={client.handleRetryWithProxy} />
        </>
      )}

      {activeView === 'collections' && (
        <CollectionsPanel
          store={cols.collectionStore} syncMode={cols.syncMode}
          onCreateFolder={cols.createFolder} onRenameFolder={cols.renameFolder} onDeleteFolder={cols.deleteFolder}
          onMoveRequest={(saved, targetFolderId) => cols.saveRequest({ id: saved.id, name: saved.name, folderId: targetFolderId, request: saved.request })}
          onDuplicateRequest={cols.duplicateRequest} onDeleteRequest={cols.deleteRequest}
          onOpenSaveModal={() => setSaveModalOpen(true)}
          onLoadRequest={(saved) => { client.loadHttpRequest(saved.request, { id: saved.id, name: saved.name, folderId: saved.folderId }); navigate('/api-client') }}
        />
      )}

      {activeView === 'history' && (
        <HistoryPanel items={cols.history} onClearHistory={cols.clearHistory} onLoadHistory={(item) => { client.loadHttpRequest(item.request, {}); navigate('/api-client') }} />
      )}

      {activeView === 'environments' && <EnvironmentsPanel vars={cols.envVars} onChange={cols.updateEnvVars} />}

      <ImportCurlModal open={importModalOpen} onCancel={() => setImportModalOpen(false)} onImport={(cmd) => { client.importCurl(cmd); setImportModalOpen(false) }} />
      <SaveRequestModal
        open={saveModalOpen} folders={cols.collectionStore.folders}
        initialName={client.activeSavedMeta.name} initialFolderId={client.activeSavedMeta.folderId}
        onCancel={() => setSaveModalOpen(false)} onCreateFolder={cols.createFolder}
        onSave={(name, folderId) => { const id = cols.saveRequest({ id: client.activeSavedMeta.id, name, folderId, request: client.currentRequest }); client.setActiveSavedMeta({ id, name, folderId }); setSaveModalOpen(false) }}
      />
      <CorsInfoModal open={client.corsModalOpen} onClose={() => client.setCorsModalOpen(false)} />
    </div>
  )
}
