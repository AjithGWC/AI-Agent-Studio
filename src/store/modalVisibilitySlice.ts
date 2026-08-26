import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from './hooks'

interface ModalVisibilityState {
  count: number
}

const initialState: ModalVisibilityState = { count: 0 }

const modalVisibilitySlice = createSlice({
  name: 'modalVisibility',
  initialState,
  reducers: {
    bump: (state, action: PayloadAction<1 | -1>) => {
      state.count = Math.max(0, state.count + action.payload)
    },
  },
})

export const { bump } = modalVisibilitySlice.actions
export default modalVisibilitySlice.reducer

// True while at least one modal/overlay anywhere in the app is open — used
// to hide chrome (like the navbar) that shouldn't compete with a modal for attention.
export function useAnyModalOpen(): boolean {
  return useAppSelector((state) => state.modalVisibility.count) > 0
}

// Call unconditionally from any component that renders a modal/overlay,
// passing whether that modal is currently open. Works both for components
// that only ever mount while open (pass `true`) and components that stay
// mounted and toggle a modal via local state (pass the boolean flag).
export function useModalOpenSignal(isOpen: boolean): void {
  const dispatch = useAppDispatch()
  useEffect(() => {
    if (!isOpen) return
    dispatch(bump(1))
    return () => {
      dispatch(bump(-1))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])
}
