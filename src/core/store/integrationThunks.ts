import { createAsyncThunk } from '@reduxjs/toolkit'
import { extractApiErrorMessage } from '@/core/services/http/error-mapper'
import { integrationConnectionApi } from '@/core/services/integrations/integrationConnectionApi'
import type { IntegrationProvider, IntegrationsStatusResponse } from '@/core/types/integration'

export const fetchIntegrationStatus = createAsyncThunk<
  IntegrationsStatusResponse,
  IntegrationProvider | undefined,
  { rejectValue: string }
>('integrations/fetchStatus', async (provider, { signal, rejectWithValue }) => {
  try {
    return await integrationConnectionApi.getStatus(provider, signal)
  } catch (err) {
    return rejectWithValue(extractApiErrorMessage(err, 'Failed to load integration status'))
  }
})
