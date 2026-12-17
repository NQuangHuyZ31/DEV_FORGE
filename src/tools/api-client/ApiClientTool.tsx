import React, { useState } from 'react'
import { Button, Card, Tabs, Tag } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CorsInfoModal } from '@/core/components/common/CorsInfoModal'
import { ToolHeader } from '@/core/components/common/ToolHeader'
import type { HttpRequest } from '@/core/types/http'
import { AuthTab } from './components/AuthTab'
import { BodyTab } from './components/BodyTab'
import { CodegenTab } from './components/CodegenTab'
import { CollectionsPanel } from './components/CollectionsPanel'
import { EnvironmentsPanel } from './components/EnvironmentsPanel'
import { FolderRunnerModal } from './components/FolderRunnerModal'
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
import { useEnvironments } from './hooks/useEnvironments'
import type { FolderRunItemResult, SavedApiRequest } from './types/apiClient'
import { runSavedRequestsFolder } from './utils/folderRunner'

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
  const { t } = useTranslation()
  const navigate = useNavigate()
  const activeView = resolveSubView(pathname)
  const cols = useCollections()
  const envs = useEnvironments()
  const client = useApiClient(initialRequest, envs.envVars, cols.addHistoryItem)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [saveTargetFolderId, setSaveTargetFolderId] = useState<string | undefined>(undefined)
  const [runnerState, setRunnerState] = useState<{ open: boolean; name: string; running: boolean; results: FolderRunItemResult[] }>({
    open: false, name: '', running: false, results: [],
  })

  const handleRunFolder = async (folderName: string, requests: SavedApiRequest[]) => {
    setRunnerState({ open: true, name: folderName, running: true, results: [] })
    await runSavedRequestsFolder(requests, envs.envVars, client.assertions, (item) => {
      setRunnerState((prev) => ({ ...prev, results: [...prev.results, item] }))
    })
    setRunnerState((prev) => ({ ...prev, running: false }))
  }

  const activeParamsCount = client.params.filter((p) => p.enabled && p.key).length
  const activeHeadersCount = client.headers.filter((h) => h.enabled && h.key).length

  return (
    <div className="tool-container">
      <ToolHeader
        title={t('toolMeta.api-client.title')}
        description={t('toolMeta.api-client.desc')}
        extra={
          <>
            <Tag color="blue" style={{ alignSelf: 'center', marginInlineEnd: 0 }}>{t(`submenus.api-client.${activeView}`, { defaultValue: VIEW_LABELS[activeView] })}</Tag>
            <Button icon={<InfoCircleOutlined />} onClick={() => client.setCorsModalOpen(true)}>{t('apiClient.corsGuide')}</Button>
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
            envProfiles={envs.profiles} activeEnvId={envs.activeProfile.id} onSelectEnv={envs.activateProfile}
            onOpenImportCurl={() => setImportModalOpen(true)} onOpenSaveModal={() => { setSaveTargetFolderId(undefined); setSaveModalOpen(true) }}
          />
          <Card style={{ marginBottom: 16 }}>
            <Tabs
              defaultActiveKey="params"
              items={[
                { key: 'params', label: `${t('apiClient.tabParams')} ${activeParamsCount ? `(${activeParamsCount})` : ''}`, children: <ParamsTab params={client.params} onParamsChange={client.setParams} /> },
                { key: 'headers', label: `${t('apiClient.tabHeaders')} ${activeHeadersCount ? `(${activeHeadersCount})` : ''}`, children: <HeadersTab headers={client.headers} onHeadersChange={client.setHeaders} /> },
                { key: 'body', label: t('apiClient.tabBody'), children: <BodyTab method={client.method} bodyType={client.bodyType} onBodyTypeChange={client.setBodyType} bodyContent={client.bodyContent} onBodyContentChange={client.setBodyContent} formData={client.formData} onFormDataChange={client.setFormData} binaryFile={client.binaryFile} onBinaryFileChange={client.setBinaryFile} /> },
                { key: 'auth', label: `${t('apiClient.tabAuth')} ${client.authType !== 'none' ? '(Active)' : ''}`, children: <AuthTab authType={client.authType} onAuthTypeChange={client.setAuthType} bearerToken={client.bearerToken} onBearerTokenChange={client.setBearerToken} apiKeyName={client.apiKeyName} onApiKeyNameChange={client.setApiKeyName} apiKeyValue={client.apiKeyValue} onApiKeyValueChange={client.setApiKeyValue} apiKeyLocation={client.apiKeyLocation} onApiKeyLocationChange={client.setApiKeyLocation} /> },
                { key: 'codegen', label: t('apiClient.tabCodegen'), children: <CodegenTab request={client.currentRequest} /> },
                { key: 'tests', label: `${t('apiClient.tabTests')} (${client.assertions.filter((a) => a.enabled).length})`, children: <TestsTab rules={client.assertions} onChange={client.setAssertions} /> },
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
          onImportCollection={cols.importCollection} onRunFolder={(name, reqs) => void handleRunFolder(name, reqs)}
          onMoveRequest={(saved, targetFolderId) => cols.saveRequest({ id: saved.id, name: saved.name, folderId: targetFolderId, request: saved.request })}
          onDuplicateRequest={cols.duplicateRequest} onDeleteRequest={cols.deleteRequest}
          onOpenSaveModal={(folderId) => { setSaveTargetFolderId(folderId); setSaveModalOpen(true) }}
          onLoadRequest={(saved) => { client.loadHttpRequest(saved.request, { id: saved.id, name: saved.name, folderId: saved.folderId }); navigate('/api-client') }}
        />
      )}

      {activeView === 'history' && (
        <HistoryPanel items={cols.history} onClearHistory={cols.clearHistory} onLoadHistory={(item) => { client.loadHttpRequest(item.request, {}); navigate('/api-client') }} />
      )}

      {activeView === 'environments' && (
        <EnvironmentsPanel
          profiles={envs.profiles} activeProfile={envs.activeProfile} syncMode={envs.syncMode}
          onSelectProfile={envs.activateProfile} onCreateProfile={envs.createProfile}
          onDeleteProfile={envs.deleteProfile} onChangeVariables={envs.updateActiveVariables}
        />
      )}

      <ImportCurlModal open={importModalOpen} onCancel={() => setImportModalOpen(false)} onImport={(cmd) => { client.importCurl(cmd); setImportModalOpen(false) }} />
      <SaveRequestModal
        open={saveModalOpen} folders={cols.collectionStore.folders}
        initialName={client.activeSavedMeta.name} initialFolderId={saveTargetFolderId ?? client.activeSavedMeta.folderId}
        onCancel={() => setSaveModalOpen(false)} onCreateFolder={cols.createFolder}
        onSave={(name, folderId) => { const id = cols.saveRequest({ id: client.activeSavedMeta.id, name, folderId, request: client.currentRequest }); client.setActiveSavedMeta({ id, name, folderId }); setSaveModalOpen(false) }}
      />
      <FolderRunnerModal open={runnerState.open} folderName={runnerState.name} running={runnerState.running} results={runnerState.results} onClose={() => setRunnerState((prev) => ({ ...prev, open: false }))} />
      <CorsInfoModal open={client.corsModalOpen} onClose={() => client.setCorsModalOpen(false)} />
    </div>
  )
}
