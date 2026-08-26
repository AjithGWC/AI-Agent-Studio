import { configureStore } from '@reduxjs/toolkit'
import apiKeyReducer from './apiKeySlice'
import themeReducer from './themeSlice'
import modalVisibilityReducer from './modalVisibilitySlice'

export const store = configureStore({
  reducer: {
    apiKey: apiKeyReducer,
    theme: themeReducer,
    modalVisibility: modalVisibilityReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
