import { getCurrentUser } from '@/lib/auth/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PermGuard } from '@/components/perm-guard'
import { Button } from '@/components/ui/button'
import { PERMISSIONS } from '@/lib/auth/permissions'
import { Plus } from 'lucide-react'

export default async function ProductsPage() {
  const user = await getCurrentUser()

  if (!user) {
    return <div>Not authenticated</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-muted-foreground">Manage your products</p>
        </div>
        <PermGuard
          require={PERMISSIONS.PRODUCT_WRITE}
          userPermissions={user.permissions}
        >
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Product
          </Button>
        </PermGuard>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Products List</CardTitle>
          <CardDescription>
            {user.permissions.includes(PERMISSIONS.PRODUCT_WRITE)
              ? 'Manage your products'
              : 'No write access. Ask a manager/owner to grant product:write.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Products will be listed here</p>
        </CardContent>
      </Card>
    </div>
  )
}

