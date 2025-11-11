import { getCurrentUser } from '@/lib/auth/utils'
import { verifyAccessToken } from '@/lib/auth/tokens'
import { cookies } from 'next/headers'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { RoleBadgeList } from '@/components/role-badge'
import { getPermissionsForRoles } from '@/lib/auth/permissions'

export default async function DashboardHome() {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('access_token')?.value
  const payload = accessToken ? await verifyAccessToken(accessToken) : null
  const user = await getCurrentUser()

  if (!user || !payload) {
    return <div>Not authenticated</div>
  }

  const permissions = getPermissionsForRoles(user.roles)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Session health and token mechanics</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Session</CardTitle>
            <CardDescription>Current user session information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">User ID</p>
              <p className="font-mono text-sm">{user.userId}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Business ID</p>
              <p className="font-mono text-sm">{user.businessId}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Roles</p>
              <RoleBadgeList roles={user.roles} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Permissions</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-md bg-muted px-2 py-1 text-xs"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security Actions</CardTitle>
            <CardDescription>Token management</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Access Token</p>
              <p className="text-xs font-mono break-all">
                {accessToken?.slice(0, 50)}...
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Expires At</p>
              <p className="text-sm">
                {new Date(payload.exp * 1000).toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

