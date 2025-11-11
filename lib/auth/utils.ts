import { cookies } from 'next/headers'
import { verifyAccessToken } from './tokens'
import { getPermissionsForRoles } from './permissions'
import type { Permission } from './permissions'

export interface AuthUser {
  userId: string
  businessId: string
  roles: string[]
  permissions: Permission[]
}

// Get current user from access token
export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('access_token')?.value

  if (!accessToken) {
    return null
  }

  const payload = await verifyAccessToken(accessToken)
  if (!payload) {
    return null
  }

  const permissions = getPermissionsForRoles(payload.roles)

  return {
    userId: payload.sub,
    businessId: payload.biz,
    roles: payload.roles,
    permissions,
  }
}

// Get refresh token from cookie
export async function getRefreshToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('refresh_token')?.value || null
}

