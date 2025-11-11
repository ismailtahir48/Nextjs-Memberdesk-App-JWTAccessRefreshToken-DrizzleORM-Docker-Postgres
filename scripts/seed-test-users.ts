// Load .env.local file FIRST using require (executes immediately)
require('dotenv').config({ path: '.env.local' })

// Verify DATABASE_URL is loaded
if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL not found in .env.local')
  console.error('Please create .env.local with DATABASE_URL="postgresql://postgres:postgres@localhost:5433/memberdesk"')
  process.exit(1)
}

// Use dynamic imports to ensure env is loaded first
async function seedTestUsers() {
  const { db } = await import('../lib/db')
  const { users, businesses, businessUsers, roles, userRoles } = await import('../lib/db/schema')
  const { eq, and } = await import('drizzle-orm')
  const bcrypt = await import('bcryptjs')
  const { ROLE_PERMISSIONS } = await import('../lib/auth/permissions')
  console.log('🌱 Starting seed process...\n')

  // Get the first business (or use a specific one)
  const business = await db.query.businesses.findFirst()
  
  if (!business) {
    console.log('❌ No business found. Please register first at /register')
    process.exit(1)
  }

  console.log(`✅ Using business: ${business.name} (${business.id})\n`)

  // Create or get roles
  const roleNames = ['manager', 'cashier', 'auditor']
  const createdRoles: Record<string, string> = {}

  for (const roleName of roleNames) {
    let role = await db.query.roles.findFirst({
      where: (roles, { eq, and }) => 
        and(eq(roles.businessId, business.id), eq(roles.name, roleName))
    })

    if (!role) {
      const [newRole] = await db.insert(roles).values({
        businessId: business.id,
        name: roleName,
        permissions: ROLE_PERMISSIONS[roleName] || [],
      }).returning()
      role = newRole
      console.log(`✅ Created role: ${roleName}`)
    } else {
      console.log(`ℹ️  Role already exists: ${roleName}`)
    }
    createdRoles[roleName] = role.id
  }

  console.log('')

  // Create test users
  const testUsers = [
    { email: 'manager@test.com', name: 'Manager User', role: 'manager' },
    { email: 'cashier@test.com', name: 'Cashier User', role: 'cashier' },
    { email: 'auditor@test.com', name: 'Auditor User', role: 'auditor' },
  ]

  // Hash password once (all users will have same password: password123)
  const passwordHash = await bcrypt.default.hash('password123', 10)

  for (const testUser of testUsers) {
    // Check if user exists
    let user = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.email, testUser.email)
    })

    if (!user) {
      [user] = await db.insert(users).values({
        email: testUser.email,
        passwordHash,
        name: testUser.name,
      }).returning()
      console.log(`✅ Created user: ${testUser.email}`)
    } else {
      console.log(`ℹ️  User already exists: ${testUser.email}`)
    }

    // Link user to business
    let businessUser = await db.query.businessUsers.findFirst({
      where: (businessUsers, { eq, and }) =>
        and(
          eq(businessUsers.userId, user.id),
          eq(businessUsers.businessId, business.id)
        )
    })

    if (!businessUser) {
      [businessUser] = await db.insert(businessUsers).values({
        businessId: business.id,
        userId: user.id,
      }).returning()
      console.log(`   → Linked ${testUser.email} to business`)
    }

    // Assign role
    const roleId = createdRoles[testUser.role]
    const existingRole = await db.query.userRoles.findFirst({
      where: (userRoles, { eq, and }) =>
        and(
          eq(userRoles.businessUserId, businessUser.id),
          eq(userRoles.roleId, roleId)
        )
    })

    if (!existingRole) {
      await db.insert(userRoles).values({
        businessUserId: businessUser.id,
        roleId: roleId,
      })
      console.log(`   → Assigned ${testUser.role} role`)
    } else {
      console.log(`   → ${testUser.role} role already assigned`)
    }
    console.log('')
  }

  console.log('🎉 Seed completed successfully!\n')
  console.log('📋 Test user credentials:')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('Manager: manager@test.com / password123')
  console.log('Cashier: cashier@test.com / password123')
  console.log('Auditor: auditor@test.com / password123')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
}

seedTestUsers()
  .then(() => {
    console.log('✅ Done!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Error seeding:', error)
    process.exit(1)
  })

