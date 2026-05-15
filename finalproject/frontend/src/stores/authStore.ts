import { create } from 'zustand'

export interface AuthUser {
  id: number
  email: string
  role: 'submitter' | 'admin'
}

interface AuthState {
  accessToken: string | null
  user: AuthUser | null
  setAuth: (accessToken: string, refreshToken: string, user: AuthUser) => void
  clearAuth: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: localStorage.getItem('accessToken'),
  user: (() => {
    const u = localStorage.getItem('authUser')
    return u ? (JSON.parse(u) as AuthUser) : null
  })(),

  setAuth: (accessToken, refreshToken, user) => {
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    localStorage.setItem('authUser', JSON.stringify(user))
    set({ accessToken, user })
  },

  clearAuth: () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('authUser')
    set({ accessToken: null, user: null })
  },
}))
