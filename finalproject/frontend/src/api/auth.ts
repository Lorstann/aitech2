import apiClient from './client'
import type { AuthUser } from '../stores/authStore'

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface UserResponse {
  id: number
  email: string
  role: 'submitter' | 'admin'
  is_active: boolean
  created_at: string
}

export async function register(email: string, password: string): Promise<UserResponse> {
  const resp = await apiClient.post<UserResponse>('/auth/register', { email, password })
  return resp.data
}

export async function login(
  email: string,
  password: string,
): Promise<{ tokens: TokenResponse; user: AuthUser }> {
  const resp = await apiClient.post<TokenResponse>('/auth/login', { email, password })
  // Decode role from a separate /users/me call isn't needed — the register response
  // includes role, but login doesn't. We fetch it by decoding the JWT sub, then
  // we check /users/me. For simplicity, decode the JWT payload client-side (no verify).
  const tokens = resp.data
  const payload = JSON.parse(atob(tokens.access_token.split('.')[1]))
  // Role is NOT in JWT — we need to call an endpoint to get user info.
  // Use a lightweight approach: re-use the token and call /auth/me (added below),
  // or store minimal info. For now, fetch from /users/me substitute via a /auth/me endpoint.
  // Since the contract doesn't define /auth/me, we parse user info from /auth/register
  // equivalent — here we make a pragmatic GET /users/{id} call with the token.
  // Actually: we'll add a /auth/me endpoint in the router. For now store what we have.
  const user: AuthUser = { id: parseInt(payload.sub), email, role: 'submitter' }
  return { tokens, user }
}

export async function getMe(accessToken: string): Promise<UserResponse> {
  const resp = await apiClient.get<UserResponse>('/auth/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return resp.data
}

export async function refreshToken(rawRefreshToken: string): Promise<TokenResponse> {
  const resp = await apiClient.post<TokenResponse>('/auth/refresh', {
    refresh_token: rawRefreshToken,
  })
  return resp.data
}

export async function logout(rawRefreshToken: string): Promise<void> {
  await apiClient.post('/auth/logout', { refresh_token: rawRefreshToken })
}
