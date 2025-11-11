import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users, businessUsers } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { generateAccessToken, generateRefreshToken, getUserRoles } from '@/lib/auth/tokens'
import { authConfig } from '@/lib/auth/config'
import { cookies } from 'next/headers'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  businessId: z.string().uuid().optional(), // Optional: if user has multiple businesses
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = loginSchema.parse(body)

    // Find user
    const user = await db.query.users.findFirst({
      where: eq(users.email, data.email),
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Verify password
    const isValid = await bcrypt.compare(data.password, user.passwordHash)
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Get user's businesses
    const userBusinesses = await db.query.businessUsers.findMany({
      where: eq(businessUsers.userId, user.id),
      with: {
        business: true,
      },
    })

    if (userBusinesses.length === 0) {
      return NextResponse.json(
        { error: 'User has no businesses' },
        { status: 400 }
      )
    }

    // Use provided businessId or first business
    const businessUser = data.businessId
      ? userBusinesses.find((ub) => ub.businessId === data.businessId)
      : userBusinesses[0]

    if (!businessUser) {
      return NextResponse.json(
        { error: 'Business not found' },
        { status: 400 }
      )
    }

    const businessId = businessUser.businessId

    // Get user roles
    const roleNames = await getUserRoles(user.id, businessId)

    // Generate tokens
    const accessToken = await generateAccessToken(user.id, businessId, roleNames)
    const { token: refreshToken } = await generateRefreshToken(user.id, businessId)

    // Set cookies
    const cookieStore = await cookies()
    cookieStore.set('access_token', accessToken, {
      httpOnly: false,
      secure: authConfig.refreshToken.secure,
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 minutes
    })

    cookieStore.set(authConfig.refreshToken.cookieName, refreshToken, {
      httpOnly: authConfig.refreshToken.httpOnly,
      secure: authConfig.refreshToken.secure,
      sameSite: authConfig.refreshToken.sameSite,
      maxAge: 14 * 24 * 60 * 60, // 14 days
    })

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      business: {
        id: businessId,
        name: businessUser.business.name,
      },
      roles: roleNames,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Login failed' },
      { status: 500 }
    )
  }
}

