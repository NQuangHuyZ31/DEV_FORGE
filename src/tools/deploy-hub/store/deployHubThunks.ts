import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { deployApi } from '../services/deployApi'
import type {
  DeployConnection,
  DeployEnvVar,
  DeploymentsPage,
  DeployProject,
  DeployProjectSettings,
  DeployProvider,
  DeployUsage,
} from '../types/deploy'

export const fetchDeployConnections = createAsyncThunk<
  DeployConnection[],
  void,
  { rejectValue: string }
>('deployHub/fetchConnections', async (_, { rejectWithValue }) => {
  try {
    return await deployApi.getConnections()
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load deploy connections'))
  }
})

export const fetchDeployProjects = createAsyncThunk<
  DeployProject[],
  DeployProvider,
  { rejectValue: string }
>('deployHub/fetchProjects', async (provider, { rejectWithValue }) => {
  try {
    return await deployApi.listProjects(provider)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load projects'))
  }
})

export interface DeployFilterParams {
  target?: string
  status?: string
}

export const fetchDeployProjectData = createAsyncThunk<
  { deployments: DeploymentsPage; envVars: DeployEnvVar[]; settings: DeployProjectSettings | null },
  { provider: DeployProvider; projectId: string; filters?: DeployFilterParams },
  { rejectValue: string }
>('deployHub/fetchProjectData', async ({ provider, projectId, filters }, { rejectWithValue }) => {
  try {
    const [deployments, envVars, settings] = await Promise.all([
      deployApi.listDeployments(provider, projectId, null, filters),
      deployApi.listEnvVars(provider, projectId),
      deployApi.getProjectSettings(provider, projectId).catch(() => null),
    ])
    return { deployments, envVars, settings }
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load project data'))
  }
})

export const fetchFilteredDeployments = createAsyncThunk<
  DeploymentsPage,
  { provider: DeployProvider; projectId: string; filters?: DeployFilterParams },
  { rejectValue: string }
>('deployHub/fetchFilteredDeployments', async ({ provider, projectId, filters }, { rejectWithValue }) => {
  try {
    return await deployApi.listDeployments(provider, projectId, null, filters)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load deployments'))
  }
})

export const fetchMoreDeployments = createAsyncThunk<
  DeploymentsPage,
  { provider: DeployProvider; projectId: string; cursor: string; filters?: DeployFilterParams },
  { rejectValue: string }
>('deployHub/fetchMoreDeployments', async ({ provider, projectId, cursor, filters }, { rejectWithValue }) => {
  try {
    return await deployApi.listDeployments(provider, projectId, cursor, filters)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load more deployments'))
  }
})

export const fetchDeployUsage = createAsyncThunk<
  DeployUsage | null,
  DeployProvider
>('deployHub/fetchUsage', async (provider) => {
  try {
    return await deployApi.getUsage(provider)
  } catch {
    return null
  }
})
