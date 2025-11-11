import { getCurrentUser } from '@/lib/auth/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PermGuard } from '@/components/perm-guard'
import { Button } from '@/components/ui/button'
import { PERMISSIONS } from '@/lib/auth/permissions'
import { Plus } from 'lucide-react'

export default async function SalesPage() {
  const user = await getCurrentUser()

  if (!user) {
    return <div>Not authenticated</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sales</h1>
          <p className="text-muted-foreground">Create and manage sales</p>
        </div>
        <PermGuard
          require={PERMISSIONS.SALE_CREATE}
          userPermissions={user.permissions}
        >
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Sale
          </Button>
        </PermGuard>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Sales</CardTitle>
          <CardDescription>Sales history</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Sales will be listed here</p>
        </CardContent>
      </Card>
    </div>
  )
}

