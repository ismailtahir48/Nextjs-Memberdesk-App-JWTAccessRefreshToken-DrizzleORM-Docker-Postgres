import { getCurrentUser } from '@/lib/auth/utils'
import { db } from '@/lib/db'
import { businessUsers } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PermGuard } from '@/components/perm-guard'
import { Button } from '@/components/ui/button'
import { PERMISSIONS } from '@/lib/auth/permissions'
import { UserPlus, User } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { RoleBadgeList } from '@/components/role-badge'
import { AddUserButton } from '@/components/add-user-button'

export default async function TeamPage() {
  const user = await getCurrentUser()

  if (!user) {
    return <div>Not authenticated</div>
  }

  // Fetch all team members for this business
  const teamMembers = await db.query.businessUsers.findMany({
    where: eq(businessUsers.businessId, user.businessId),
    with: {
      user: true,
      userRoles: {
        with: {
          role: true,
        },
      },
    },
    orderBy: (businessUsers, { asc }) => [asc(businessUsers.createdAt)],
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Team</h1>
          <p className="text-muted-foreground">Manage team members</p>
        </div>
        <div className="flex gap-2">
          <PermGuard
            require={PERMISSIONS.USER_INVITE}
            userPermissions={user.permissions}
          >
            <AddUserButton />
          </PermGuard>
          <PermGuard
            require={PERMISSIONS.USER_INVITE}
            userPermissions={user.permissions}
          >
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Invite User
            </Button>
          </PermGuard>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>Members and their roles</CardDescription>
        </CardHeader>
        <CardContent>
          {teamMembers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No team members yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamMembers.map((member) => {
                  const roles = member.userRoles.map((ur) => ur.role.name)
                  return (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        {member.user.name || 'No name'}
                      </TableCell>
                      <TableCell>{member.user.email}</TableCell>
                      <TableCell>
                        <RoleBadgeList roles={roles} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

