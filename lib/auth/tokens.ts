import { SignJWT, jwtVerify } from 'jose'
import { authConfig } from './config'
import { db } from '@/lib/db'
import { refreshTokens, users, businessUsers, userRoles, roles } from '@/lib/db/schema'
import { eq, and, isNull } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'crypto'

export interface AccessTokenPayload {
  sub: string // user id
  biz: string // business id
  roles: string[] // role names
  exp: number
}

export interface RefreshTokenPayload {
  sub: string // user id
  biz: string // business id
  jti: string // token id
  chainId: string // chain id for rotation
  exp: number
}

// Generate Access Token
export async function generateAccessToken(
  userId: string,
  businessId: string,
  roleNames: string[]
): Promise<string> {
  const expiresIn = authConfig.accessToken.expiresIn
  const expiresAt = Math.floor(Date.now() / 1000) + parseExpiresIn(expiresIn)

  const payload: AccessTokenPayload = {
    sub: userId,
    biz: businessId,
    roles: roleNames,
    exp: expiresAt,
  }

  const secret = new TextEncoder().encode(authConfig.accessToken.secret)
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret)

  return token
}

// Generate Refresh Token with rotation support
export async function generateRefreshToken(
  userId: string,
  businessId: string,
  parentTokenId?: string
): Promise<{ token: string; tokenId: string; chainId: string }> {
  const expiresIn = authConfig.refreshToken.expiresIn
  const expiresAt = Math.floor(Date.now() / 1000) + parseExpiresIn(expiresIn)

  // Get chain ID from parent token if exists, otherwise create new
  let chainId: string
  if (parentTokenId) {
    const parentToken = await db.query.refreshTokens.findFirst({
      where: eq(refreshTokens.id, parentTokenId),
    })
    chainId = parentToken?.chainId || randomUUID()
  } else {
    chainId = randomUUID()
  }

  const tokenId = randomUUID()
  const rawToken = randomUUID() + randomUUID() // Generate a secure random token
  const tokenHash = await bcrypt.hash(rawToken, 10)

  // Store in database
  await db.insert(refreshTokens).values({
    id: tokenId,
    userId,
    businessId,
    tokenHash,
    chainId,
    parentTokenId: parentTokenId || null,
    expiresAt: new Date(expiresAt * 1000),
  })

  const payload: RefreshTokenPayload = {
    sub: userId,
    biz: businessId,
    jti: tokenId,
    chainId,
    exp: expiresAt,
  }

  const secret = new TextEncoder().encode(authConfig.refreshToken.secret)
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret)

  return { token: rawToken, tokenId, chainId }
}

// Verify Access Token
export async function verifyAccessToken(
  token: string
): Promise<AccessTokenPayload | null> {
  try {
    const secret = new TextEncoder().encode(authConfig.accessToken.secret)
    const { payload } = await jwtVerify(token, secret)
    return payload as AccessTokenPayload
  } catch {
    return null
  }
}

// Verify Refresh Token from cookie (raw token) and check database
export async function verifyRefreshToken(
  rawToken: string
): Promise<{ tokenId: string; userId: string; businessId: string; chainId: string } | null> {
  try {
    // Find token by comparing hash
    const allTokens = await db.query.refreshTokens.findMany({
      where: and(
        isNull(refreshTokens.revokedAt)
      ),
    })

    // Find matching token by comparing hash
    let dbToken = null
    for (const token of allTokens) {
      const isValid = await bcrypt.compare(rawToken, token.tokenHash)
      if (isValid) {
        dbToken = token
        break
      }
    }

    if (!dbToken) {
      return null
    }

    // Check expiration
    if (new Date() > dbToken.expiresAt) {
      return null
    }

    return {
      tokenId: dbToken.id,
      userId: dbToken.userId,
      businessId: dbToken.businessId,
      chainId: dbToken.chainId,
    }
  } catch {
    return null
  }
}

// Rotate Refresh Token (revoke old, create new)
export async function rotateRefreshToken(
  oldTokenId: string,
  userId: string,
  businessId: string
): Promise<{ token: string; tokenId: string; chainId: string }> {
  // Revoke old token
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.id, oldTokenId))

  // Generate new token in same chain
  return generateRefreshToken(userId, businessId, oldTokenId)
}

// Revoke all refresh tokens for a user (on reuse detection)
export async function revokeAllRefreshTokensForUser(
  userId: string,
  chainId: string
): Promise<void> {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(refreshTokens.userId, userId),
        eq(refreshTokens.chainId, chainId)
      )
    )
}

// Get user roles for a business
export async function getUserRoles(
  userId: string,
  businessId: string
): Promise<string[]> {
  const businessUser = await db.query.businessUsers.findFirst({
    where: and(
      eq(businessUsers.userId, userId),
      eq(businessUsers.businessId, businessId)
    ),
    with: {
      userRoles: {
        with: {
          role: true,
        },
      },
    },
  })

  if (!businessUser) {
    return []
  }

  return businessUser.userRoles.map((ur) => ur.role.name)
}

// Helper to parse expires in string (e.g., "15m", "14d")
function parseExpiresIn(expiresIn: string): number {
  const match = expiresIn.match(/^(\d+)([smhd])$/)
  if (!match) return 900 // default 15 minutes

  const value = parseInt(match[1])
  const unit = match[2]

  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  }

  return value * (multipliers[unit] || 60)
}

