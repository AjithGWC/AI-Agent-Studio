import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { useAppDispatch, useAppSelector } from './hooks'

export type Theme = 'dark' | 'light'

const THEME_STORAGE_KEY = 'agent-studio.theme'

function getInitialTheme(): Theme {
  const saved = localStorage.getItem(THEME_STORAGE_KEY)
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: getInitialTheme(),
  reducers: {
    setTheme: (_state, action: PayloadAction<Theme>) => {
      localStorage.setItem(THEME_STORAGE_KEY, action.payload)
      return action.payload
    },
    toggleTheme: (state) => {
      const next: Theme = state === 'dark' ? 'light' : 'dark'
      localStorage.setItem(THEME_STORAGE_KEY, next)
      return next
    },
  },
})

export const { setTheme, toggleTheme } = themeSlice.actions
export default themeSlice.reducer

// Preserves the original ThemeContext hook's shape. The `data-theme` DOM
// attribute sync stays in AppShell (App.tsx) since it must run exactly once
// near the app root, not once per component that calls this hook.
export function useTheme() {
  const theme = useAppSelector((state) => state.theme)
  const dispatch = useAppDispatch()
  return {
    theme,
    setTheme: (next: Theme) => dispatch(setTheme(next)),
    toggleTheme: () => dispatch(toggleTheme()),
  }
}
