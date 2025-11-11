// Permission definitions
export const PERMISSIONS = {
  PRODUCT_READ: 'product:read',
  PRODUCT_WRITE: 'product:write',
  SALE_CREATE: 'sale:create',
  REPORT_READ: 'report:read',
  USER_INVITE: 'user:invite',
  ROLE_MANAGE: 'role:manage', // owner/manager only
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

// Role to permissions mapping
export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  owner: [
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.PRODUCT_WRITE,
    PERMISSIONS.SALE_CREATE,
    PERMISSIONS.REPORT_READ,
    PERMISSIONS.USER_INVITE,
    PERMISSIONS.ROLE_MANAGE,
  ],
  manager: [
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.PRODUCT_WRITE,
    PERMISSIONS.SALE_CREATE,
    PERMISSIONS.REPORT_READ,
    PERMISSIONS.USER_INVITE,
  ],
  cashier: [
    PERMISSIONS.PRODUCT_READ,
    PERMISSIONS.SALE_CREATE,
  ],
  auditor: [
    PERMISSIONS.REPORT_READ,
  ],
  member: [], // Public members have no permissions
}

// Route to permission mapping
export const ROUTE_PERMS: Record<string, Permission[]> = {
  '/dashboard/products:GET': [PERMISSIONS.PRODUCT_READ],
  '/dashboard/products:POST': [PERMISSIONS.PRODUCT_WRITE],
  '/dashboard/products:PUT': [PERMISSIONS.PRODUCT_WRITE],
  '/dashboard/products:DELETE': [PERMISSIONS.PRODUCT_WRITE],
  '/dashboard/sales:POST': [PERMISSIONS.SALE_CREATE],
  '/dashboard/reports:GET': [PERMISSIONS.REPORT_READ],
  '/dashboard/team:POST': [PERMISSIONS.USER_INVITE],
  '/dashboard/settings/roles:PUT': [PERMISSIONS.ROLE_MANAGE],
  '/dashboard/settings/roles:POST': [PERMISSIONS.ROLE_MANAGE],
} as const

// Get permissions for roles
export function getPermissionsForRoles(roleNames: string[]): Permission[] {
  const permissions = new Set<Permission>()
  
  for (const roleName of roleNames) {
    const rolePerms = ROLE_PERMISSIONS[roleName] || []
    rolePerms.forEach((perm) => permissions.add(perm))
  }
  
  return Array.from(permissions)
}

// Check if user has permission
export function hasPermission(
  userPermissions: Permission[],
  requiredPermission: Permission
): boolean {
  return userPermissions.includes(requiredPermission)
}

// Check if user has any of the required permissions
export function hasAnyPermission(
  userPermissions: Permission[],
  requiredPermissions: Permission[]
): boolean {
  return requiredPermissions.some((perm) => userPermissions.includes(perm))
}

