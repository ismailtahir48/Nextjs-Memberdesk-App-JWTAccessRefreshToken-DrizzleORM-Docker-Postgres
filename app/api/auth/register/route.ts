import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { businesses, users, businessUsers, roles, userRoles } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { generateAccessToken, generateRefreshToken, getUserRoles } from '@/lib/auth/tokens'
import { authConfig } from '@/lib/auth/config'
import { cookies } from 'next/headers'

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  businessName: z.string().min(1),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = registerSchema.parse(body)

    // Check if user exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, data.email),
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    }

    // Create user
    const passwordHash = await bcrypt.hash(data.password, 10)
    const [newUser] = await db
      .insert(users)
      .values({
        email: data.email,
        passwordHash,
        name: data.name,
      })
      .returning()

    // Create business
    const businessSlug = data.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const [newBusiness] = await db
      .insert(businesses)
      .values({
        name: data.businessName,
        slug: businessSlug,
      })
      .returning()

    // Link user to business
    const [businessUser] = await db
      .insert(businessUsers)
      .values({
        businessId: newBusiness.id,
        userId: newUser.id,
      })
      .returning()

    // Create owner role for this business
    const [ownerRole] = await db
      .insert(roles)
      .values({
        businessId: newBusiness.id,
        name: 'owner',
        permissions: [
          'product:read',
          'product:write',
          'sale:create',
          'report:read',
          'user:invite',
          'role:manage',
        ],
      })
      .returning()

    // Assign owner role to user
    await db.insert(userRoles).values({
      businessUserId: businessUser.id,
      roleId: ownerRole.id,
    })

    // Generate tokens
    const roleNames = await getUserRoles(newUser.id, newBusiness.id)
    const accessToken = await generateAccessToken(
      newUser.id,
      newBusiness.id,
      roleNames
    )
    const { token: refreshToken } = await generateRefreshToken(
      newUser.id,
      newBusiness.id
    )

    // Set cookies
    const cookieStore = await cookies()
    cookieStore.set('access_token', accessToken, {
      httpOnly: false, // Access token in memory or non-HttpOnly cookie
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
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
      },
      business: {
        id: newBusiness.id,
        name: newBusiness.name,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }
    console.error('Register error:', error)
    return NextResponse.json(
      { error: 'Registration failed' },
      { status: 500 }
    )
  }
}

