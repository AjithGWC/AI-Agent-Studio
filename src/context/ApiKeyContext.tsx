import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

const STORAGE_KEY = 'agent-studio.api-key'

interface ApiKeyContextValue {
  apiKey: string | null
  isConnected: boolean
  connect: (key: string, remember: boolean) => void
  disconnect: () => void
}

const ApiKeyContext = createContext<ApiKeyContextValue | null>(null)

export function ApiKeyProvider({ children }: { children: ReactNode }) {
  const [apiKey, setApiKey] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY))

  const connect = useCallback((key: string, remember: boolean) => {
    setApiKey(key)
    if (remember) {
      localStorage.setItem(STORAGE_KEY, key)
    }
  }, [])

  const disconnect = useCallback(() => {
    setApiKey(null)
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  const value = useMemo(
    () => ({ apiKey, isConnected: apiKey !== null, connect, disconnect }),
    [apiKey, connect, disconnect],
  )

  return <ApiKeyContext.Provider value={value}>{children}</ApiKeyContext.Provider>
}

export function useApiKey(): ApiKeyContextValue {
  const ctx = useContext(ApiKeyContext)
  if (!ctx) throw new Error('useApiKey must be used within an ApiKeyProvider')
  return ctx
}
