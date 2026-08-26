import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { useAppDispatch, useAppSelector } from './hooks'

const STORAGE_KEY = 'agent-studio.api-key'

interface ApiKeyState {
  apiKey: string | null
}

const initialState: ApiKeyState = {
  apiKey: localStorage.getItem(STORAGE_KEY),
}

const apiKeySlice = createSlice({
  name: 'apiKey',
  initialState,
  reducers: {
    connect: (state, action: PayloadAction<{ key: string; remember: boolean }>) => {
      state.apiKey = action.payload.key
      if (action.payload.remember) {
        localStorage.setItem(STORAGE_KEY, action.payload.key)
      }
    },
    disconnect: (state) => {
      state.apiKey = null
      localStorage.removeItem(STORAGE_KEY)
    },
  },
})

export const { connect, disconnect } = apiKeySlice.actions
export default apiKeySlice.reducer

// Preserves the original ApiKeyContext hook's shape so consumers only need
// to change their import path, not any call sites.
export function useApiKey() {
  const apiKey = useAppSelector((state) => state.apiKey.apiKey)
  const dispatch = useAppDispatch()
  return {
    apiKey,
    isConnected: apiKey !== null,
    connect: (key: string, remember: boolean) => dispatch(connect({ key, remember })),
    disconnect: () => dispatch(disconnect()),
  }
}
