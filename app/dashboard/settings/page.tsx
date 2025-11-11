import { getCurrentUser } from '@/lib/auth/utils'
import { db } from '@/lib/db'
import { roles } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PERMISSIONS } from '@/lib/auth/permissions'
import { ManageRolesButton } from '@/components/manage-roles-button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export default async function SettingsPage() {
  const user = await getCurrentUser()

  if (!user) {
    return <div>Not authenticated</div>
  }

  const canManageRoles = user.permissions.includes(PERMISSIONS.ROLE_MANAGE)

  // Fetch existing roles
  const businessRoles = canManageRoles
    ? await db.query.roles.findMany({
        where: eq(roles.businessId, user.businessId),
        orderBy: (roles, { asc }) => [asc(roles.name)],
      })
    : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and business settings</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Roles & Permissions</CardTitle>
              <CardDescription>
                {canManageRoles
                  ? 'Manage roles and permissions for your business'
                  : 'Requires role:manage permission (owner/manager only)'}
              </CardDescription>
            </div>
            {canManageRoles && <ManageRolesButton />}
          </div>
        </CardHeader>
        <CardContent>
          {canManageRoles ? (
            <div className="space-y-4">
              {businessRoles.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No roles created yet. Create your first role to get started.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role Name</TableHead>
                      <TableHead>Permissions</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {businessRoles.map((role) => (
                      <TableRow key={role.id}>
                        <TableCell className="font-medium">{role.name}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(role.permissions as string[]).map((perm) => (
                              <span
                                key={perm}
                                className="rounded-md bg-muted px-2 py-1 text-xs"
                              >
                                {perm}
                              </span>
                            ))}
                            {(!role.permissions || (role.permissions as string[]).length === 0) && (
                              <span className="text-xs text-muted-foreground">No permissions</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(role.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              You don't have permission to manage roles.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

