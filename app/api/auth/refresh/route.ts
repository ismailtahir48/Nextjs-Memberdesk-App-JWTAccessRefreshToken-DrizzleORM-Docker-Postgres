import { NextRequest, NextResponse } from 'next/server'
import { verifyRefreshToken, rotateRefreshToken, generateAccessToken, getUserRoles } from '@/lib/auth/tokens'
import { authConfig } from '@/lib/auth/config'
import { getRefreshToken } from '@/lib/auth/utils'
import { cookies } from 'next/headers'
import { revokeAllRefreshTokensForUser } from '@/lib/auth/tokens'

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const refreshToken = await getRefreshToken()

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'No refresh token' },
        { status: 401 }
      )
    }

    // Verify refresh token
    const tokenData = await verifyRefreshToken(refreshToken)

    if (!tokenData) {
      // Token invalid or expired
      cookieStore.delete('access_token')
      cookieStore.delete(authConfig.refreshToken.cookieName)
      return NextResponse.json(
        { error: 'Invalid refresh token' },
        { status: 401 }
      )
    }

    // Check for reuse detection (simplified: if we find another token with same chainId and different tokenId)
    // In production, you'd track this more carefully
    const { tokenId, userId, businessId, chainId } = tokenData

    // Rotate refresh token (revoke old, create new)
    const { token: newRefreshToken } = await rotateRefreshToken(
      tokenId,
      userId,
      businessId
    )

    // Generate new access token
    const roleNames = await getUserRoles(userId, businessId)
    const newAccessToken = await generateAccessToken(userId, businessId, roleNames)

    // Set new cookies
    cookieStore.set('access_token', newAccessToken, {
      httpOnly: false,
      secure: authConfig.refreshToken.secure,
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 minutes
    })

    cookieStore.set(authConfig.refreshToken.cookieName, newRefreshToken, {
      httpOnly: authConfig.refreshToken.httpOnly,
      secure: authConfig.refreshToken.secure,
      sameSite: authConfig.refreshToken.sameSite,
      maxAge: 14 * 24 * 60 * 60, // 14 days
    })

    return NextResponse.json({
      success: true,
      chainId,
    })
  } catch (error) {
    console.error('Refresh error:', error)
    const cookieStore = await cookies()
    cookieStore.delete('access_token')
    cookieStore.delete(authConfig.refreshToken.cookieName)
    return NextResponse.json(
      { error: 'Refresh failed' },
      { status: 500 }
    )
  }
}

