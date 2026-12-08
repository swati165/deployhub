const ACCESS_TOKEN_KEY = 'deployflow_access_token'
const REFRESH_TOKEN_KEY = 'deployflow_refresh_token'
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api')
  .replace(/\/+$/, '')

async function authenticate(path, credentials) {
  const response = await fetch(`${API_BASE_URL}/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(payload?.error?.message || 'Unable to authenticate.')
    error.status = response.status
    error.code = payload?.error?.code
    throw error
  }
  if (!payload?.access_token || !payload?.refresh_token) {
    throw new Error('The authentication service returned an invalid response.')
  }

  localStorage.setItem(ACCESS_TOKEN_KEY, payload.access_token)
  localStorage.setItem(REFRESH_TOKEN_KEY, payload.refresh_token)
  return payload.user
}

export async function loginUser(email, password) {
  return authenticate('login', { email, password })
}

export async function registerUser(name, email, password) {
  return authenticate('register', { name, email, password })
}

export async function logoutUser() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  try {
    if (refreshToken) {
      const response = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })
      if (!response.ok) {
        console.error('The API did not revoke the refresh token during logout.')
      }
    }
  } catch (error) {
    console.error('Could not reach the API to revoke the refresh token.', error)
  } finally {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }
}

export function isAuthenticated() {
  return !!localStorage.getItem(ACCESS_TOKEN_KEY)
}