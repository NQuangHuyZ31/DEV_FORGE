import React, { useEffect, useState } from 'react'
import { Alert, Col, Form, Input, Modal, Row, Select, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { DEPLOY_FRAMEWORK_PRESETS, slugifyProjectName } from '../configs/deployFrameworks'
import { deployApi } from '../services/deployApi'
import type { CreateDeployProjectPayload, CreateDeployProjectResult, GitHubRepoOption } from '../types/deploy'
import { DeployEnvFields } from './DeployEnvFields'

export interface DeployRepoModalProps {
  open: boolean
  onClose: () => void
  onDeployed: (result: CreateDeployProjectResult) => Promise<void>
}

export const DeployRepoModal: React.FC<DeployRepoModalProps> = ({ open, onClose, onDeployed }) => {
  const { t } = useTranslation()
  const [form] = Form.useForm<CreateDeployProjectPayload>()
  const [repos, setRepos] = useState<GitHubRepoOption[]>([])
  const [branches, setBranches] = useState<string[]>(['main'])
  const [githubReady, setGithubReady] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    deployApi.listGithubRepos()
      .then((list) => { setRepos(list); setGithubReady(true) })
      .catch(() => { setRepos([]); setGithubReady(false) })
  }, [open])

  const handleSelectRepo = async (fullName: string) => {
    const found = repos.find((r) => r.full_name === fullName)
    form.setFieldsValue({
      repo: fullName,
      name: slugifyProjectName(found?.name ?? fullName.split('/')[1] ?? ''),
      branch: found?.default_branch ?? 'main',
    })
    const [owner, repo] = fullName.split('/')
    if (!owner || !repo) return
    try {
      const list = await deployApi.listGithubBranches(owner, repo)
      if (list.length > 0) setBranches(list.map((b) => b.name))
    } catch { setBranches([found?.default_branch ?? 'main']) }
  }

  const handleFrameworkChange = (value: string) => {
    const preset = DEPLOY_FRAMEWORK_PRESETS.find((p) => p.value === value)
    if (preset) {
      form.setFieldsValue({ build_command: preset.buildCommand, output_directory: preset.outputDirectory })
    }
  }

  const handleSubmit = async (values: CreateDeployProjectPayload) => {
    setSubmitting(true)
    try {
      const result = await deployApi.createAndDeployProject({ ...values, provider: 'vercel' })
      message.success(t('deployHub.deployRepo.successToast', { name: result.project_name }))
      form.resetFields()
      onClose()
      await onDeployed(result)
    } catch (err) {
      message.error(extractApiErrorMessage(err, t('deployHub.deployRepo.errorToast')))
    } finally { setSubmitting(false) }
  }

  return (
    <Modal
      open={open}
      title={t('deployHub.deployRepo.modalTitle')}
      okText={t('deployHub.deployRepo.submitBtn')}
      confirmLoading={submitting}
      onCancel={onClose}
      onOk={() => form.submit()}
      width={620}
      destroyOnHidden
    >
      <Alert type="info" showIcon className="!mb-3" title={t('deployHub.deployRepo.githubAppHint')} />
      {!githubReady && (
        <Alert type="warning" showIcon className="!mb-3" title={t('deployHub.deployRepo.githubNotConnected')} />
      )}
      <Form
        form={form}
        layout="vertical"
        initialValues={{ branch: 'main', framework: 'vite', build_command: 'npm run build', output_directory: 'dist' }}
        onFinish={(v) => void handleSubmit(v)}
      >
        <Form.Item name="repo" label={t('deployHub.deployRepo.repoLabel')} rules={[{ required: true, pattern: /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/, message: t('deployHub.deployRepo.repoInvalid') }]}>
          {repos.length > 0 ? (
            <Select
              showSearch
              placeholder={t('deployHub.deployRepo.repoPlaceholder')}
              onChange={(val) => void handleSelectRepo(val)}
              options={repos.map((r) => ({ value: r.full_name, label: `${r.full_name}${r.private ? ' (private)' : ''}` }))}
            />
          ) : (
            <Input placeholder="owner/repo" />
          )}
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="name" label={t('deployHub.deployRepo.nameLabel')} rules={[{ required: true, pattern: /^[a-z0-9][a-z0-9._-]{0,99}$/ }]}>
              <Input placeholder="my-web-app" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="branch" label={t('deployHub.deployRepo.branchLabel')} rules={[{ required: true }]}>
              {repos.length > 0 ? (
                <Select showSearch options={branches.map((b) => ({ value: b, label: b }))} />
              ) : (
                <Input placeholder="main" />
              )}
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="framework" label={t('deployHub.deployRepo.frameworkLabel')}>
              <Select options={DEPLOY_FRAMEWORK_PRESETS.map((p) => ({ value: p.value, label: p.label }))} onChange={handleFrameworkChange} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="root_directory" label={t('deployHub.deployRepo.rootDirLabel')}>
              <Input placeholder="./ (optional)" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="build_command" label={t('deployHub.settingBuildCmd')}>
              <Input placeholder="npm run build" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="output_directory" label={t('deployHub.settingOutputDir')}>
              <Input placeholder="dist" />
            </Form.Item>
          </Col>
        </Row>
        <DeployEnvFields />
      </Form>
    </Modal>
  )
}
