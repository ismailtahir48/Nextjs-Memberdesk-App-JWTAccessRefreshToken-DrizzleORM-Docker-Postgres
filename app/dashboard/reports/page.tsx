import { getCurrentUser } from '@/lib/auth/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PERMISSIONS } from '@/lib/auth/permissions'

export default async function ReportsPage() {
  const user = await getCurrentUser()

  if (!user) {
    return <div>Not authenticated</div>
  }

  const hasReadAccess = user.permissions.includes(PERMISSIONS.REPORT_READ)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports</h1>
        <p className="text-muted-foreground">View analytics and reports</p>
      </div>

      {hasReadAccess ? (
        <Card>
          <CardHeader>
            <CardTitle>Reports</CardTitle>
            <CardDescription>Analytics and insights</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Reports will be displayed here</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              You don't have permission to view reports. Requires report:read permission.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

