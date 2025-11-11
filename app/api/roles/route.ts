import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { roles } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/utils'
import { PERMISSIONS } from '@/lib/auth/permissions'

const createRoleSchema = z.object({
  name: z.string().min(1).max(100),
  permissions: z.array(z.string()),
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

    // Check if user has role:manage permission
    if (!user.permissions.includes(PERMISSIONS.ROLE_MANAGE)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const data = createRoleSchema.parse(body)

    // Check if role already exists for this business
    const existingRole = await db.query.roles.findFirst({
      where: (roles, { eq, and }) =>
        and(
          eq(roles.businessId, user.businessId),
          eq(roles.name, data.name)
        ),
    })

    if (existingRole) {
      return NextResponse.json(
        { error: 'Role with this name already exists' },
        { status: 400 }
      )
    }

    // Create the role
    const [newRole] = await db
      .insert(roles)
      .values({
        businessId: user.businessId,
        name: data.name,
        permissions: data.permissions,
      })
      .returning()

    return NextResponse.json({
      success: true,
      role: {
        id: newRole.id,
        name: newRole.name,
        permissions: newRole.permissions,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }
    console.error('Create role error:', error)
    return NextResponse.json(
      { error: 'Failed to create role' },
      { status: 500 }
    )
  }
}

// Get all roles for the current business
export async function GET() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const businessRoles = await db.query.roles.findMany({
      where: (roles, { eq }) => eq(roles.businessId, user.businessId),
      orderBy: (roles, { asc }) => [asc(roles.name)],
    })

    return NextResponse.json({
      success: true,
      roles: businessRoles,
    })
  } catch (error) {
    console.error('Get roles error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch roles' },
      { status: 500 }
    )
  }
}

