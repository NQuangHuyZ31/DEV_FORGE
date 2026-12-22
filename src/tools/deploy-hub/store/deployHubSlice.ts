import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  DeployConnection,
  DeployEnvVar,
  DeploymentItem,
  DeployProject,
  DeployProjectSettings,
  DeployProvider,
  DeployUsage,
} from '../types/deploy'
import {
  fetchDeployConnections,
  fetchDeployProjectData,
  fetchDeployProjects,
  fetchDeployUsage,
  fetchFilteredDeployments,
  fetchMoreDeployments,
} from './deployHubThunks'

export interface DeployHubState {
  provider: DeployProvider
  connections: DeployConnection[]
  projects: DeployProject[]
  selectedProject: string
  deployments: DeploymentItem[]
  nextCursor: string | null
  hasMore: boolean
  targetFilter: string
  statusFilter: string
  envVars: DeployEnvVar[]
  projectSettings: DeployProjectSettings | null
  usage: DeployUsage | null
  loading: boolean
  projectsLoading: boolean
  loadingMore: boolean
  error: string | null
}

const initialState: DeployHubState = {
  provider: 'vercel',
  connections: [],
  projects: [],
  selectedProject: '',
  deployments: [],
  nextCursor: null,
  hasMore: false,
  targetFilter: 'all',
  statusFilter: 'all',
  envVars: [],
  projectSettings: null,
  usage: null,
  loading: false,
  projectsLoading: false,
  loadingMore: false,
  error: null,
}

export const deployHubSlice = createSlice({
  name: 'deployHub',
  initialState,
  reducers: {
    setDeployProvider(state, action: PayloadAction<DeployProvider>) {
      state.provider = action.payload
      state.projects = []
      state.selectedProject = ''
      state.deployments = []
      state.nextCursor = null
      state.hasMore = false
      state.envVars = []
      state.projectSettings = null
      state.usage = null
      state.error = null
    },
    setSelectedDeployProject(state, action: PayloadAction<string>) {
      state.selectedProject = action.payload
    },
    removeDeploymentsByIds(state, action: PayloadAction<string[]>) {
      const removed = new Set(action.payload)
      state.deployments = state.deployments.filter((d) => !removed.has(d.id))
    },
    setDeployFilters(state, action: PayloadAction<{ target?: string; status?: string }>) {
      if (action.payload.target !== undefined) state.targetFilter = action.payload.target
      if (action.payload.status !== undefined) state.statusFilter = action.payload.status
    },
    resetDeployHub(state) {
      state.connections = []
      state.projects = []
      state.selectedProject = ''
      state.deployments = []
      state.nextCursor = null
      state.hasMore = false
      state.envVars = []
      state.projectSettings = null
      state.usage = null
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDeployConnections.fulfilled, (state, action) => {
        state.connections = action.payload
      })
      .addCase(fetchDeployConnections.rejected, (state, action) => {
        state.connections = []
        state.error = action.payload ?? null
      })
      .addCase(fetchDeployProjects.pending, (state) => {
        state.projectsLoading = true
        state.error = null
      })
      .addCase(fetchDeployProjects.fulfilled, (state, action) => {
        state.projectsLoading = false
        state.projects = action.payload
        if (!action.payload.some((p) => p.id === state.selectedProject)) {
          state.selectedProject = action.payload[0]?.id ?? ''
        }
      })
      .addCase(fetchDeployProjects.rejected, (state, action) => {
        state.projectsLoading = false
        state.projects = []
        state.selectedProject = ''
        state.error = action.payload ?? null
      })
      .addCase(fetchDeployProjectData.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchDeployProjectData.fulfilled, (state, action) => {
        state.loading = false
        state.deployments = action.payload.deployments.items
        state.nextCursor = action.payload.deployments.next_cursor
        state.hasMore = action.payload.deployments.has_more
        state.envVars = action.payload.envVars
        state.projectSettings = action.payload.settings
      })
      .addCase(fetchDeployProjectData.rejected, (state, action) => {
        state.loading = false
        state.deployments = []
        state.nextCursor = null
        state.hasMore = false
        state.envVars = []
        state.projectSettings = null
        state.error = action.payload ?? null
      })
      .addCase(fetchFilteredDeployments.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchFilteredDeployments.fulfilled, (state, action) => {
        state.loading = false
        state.deployments = action.payload.items
        state.nextCursor = action.payload.next_cursor
        state.hasMore = action.payload.has_more
      })
      .addCase(fetchFilteredDeployments.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? null
      })
      .addCase(fetchMoreDeployments.pending, (state) => {
        state.loadingMore = true
      })
      .addCase(fetchMoreDeployments.fulfilled, (state, action) => {
        state.loadingMore = false
        const seen = new Set(state.deployments.map((d) => d.id))
        state.deployments.push(...action.payload.items.filter((d) => !seen.has(d.id)))
        state.nextCursor = action.payload.next_cursor
        state.hasMore = action.payload.has_more
      })
      .addCase(fetchMoreDeployments.rejected, (state) => {
        state.loadingMore = false
      })
      .addCase(fetchDeployUsage.fulfilled, (state, action) => {
        state.usage = action.payload
      })
  },
})

export const { setDeployProvider, setSelectedDeployProject, removeDeploymentsByIds, setDeployFilters, resetDeployHub } = deployHubSlice.actions
export const deployHubReducer = deployHubSlice.reducer

import { rootReducer } from '@/core/store/store'
rootReducer.inject(deployHubSlice)

declare module '@/core/store/store' {
  export interface LazyLoadedSlices {
    deployHub: DeployHubState
  }
}
