import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users, businessUsers, userRoles } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { getCurrentUser } from '@/lib/auth/utils'
import { PERMISSIONS } from '@/lib/auth/permissions'

const addUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  roleId: z.string().uuid(),
})

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user has user:invite permission
    if (!user.permissions.includes(PERMISSIONS.USER_INVITE)) {
      return NextResponse.json(
        { error: 'Insufficient permissions. Requires user:invite' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const data = addUserSchema.parse(body)

    // Check if user already exists
    const existingUser = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.email, data.email),
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      )
    }

    // Verify role exists and belongs to the business
    const role = await db.query.roles.findFirst({
      where: (roles, { eq, and }) =>
        and(
          eq(roles.id, data.roleId),
          eq(roles.businessId, user.businessId)
        ),
    })

    if (!role) {
      return NextResponse.json(
        { error: 'Role not found or does not belong to your business' },
        { status: 400 }
      )
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10)

    // Create user
    const [newUser] = await db
      .insert(users)
      .values({
        email: data.email,
        passwordHash,
        name: data.name,
      })
      .returning()

    // Link user to business
    const [businessUser] = await db
      .insert(businessUsers)
      .values({
        businessId: user.businessId,
        userId: newUser.id,
      })
      .returning()

    // Assign role
    await db.insert(userRoles).values({
      businessUserId: businessUser.id,
      roleId: data.roleId,
    })

    return NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }
    console.error('Add user error:', error)
    return NextResponse.json(
      { error: 'Failed to add user' },
      { status: 500 }
    )
  }
}

