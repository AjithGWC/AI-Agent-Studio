import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface ModalVisibilityContextValue {
  count: number
  bump: (delta: 1 | -1) => void
}

const ModalVisibilityContext = createContext<ModalVisibilityContextValue | null>(null)

export function ModalVisibilityProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0)
  const bump = (delta: 1 | -1) => setCount((prev) => Math.max(0, prev + delta))
  return <ModalVisibilityContext.Provider value={{ count, bump }}>{children}</ModalVisibilityContext.Provider>
}

// True while at least one modal/overlay anywhere in the app is open — used to
// hide chrome (like the navbar) that shouldn't compete with a modal for attention.
export function useAnyModalOpen(): boolean {
  const ctx = useContext(ModalVisibilityContext)
  return (ctx?.count ?? 0) > 0
}

// Call unconditionally from any component that renders a modal/overlay,
// passing whether that modal is currently open. Works both for components
// that only ever mount while open (pass `true`) and components that stay
// mounted and toggle a modal via local state (pass the boolean flag).
export function useModalOpenSignal(isOpen: boolean): void {
  const ctx = useContext(ModalVisibilityContext)
  useEffect(() => {
    if (!ctx || !isOpen) return
    ctx.bump(1)
    return () => ctx.bump(-1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])
}
