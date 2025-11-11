import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/utils'
import { verifyAccessToken } from '@/lib/auth/tokens'
import { getPermissionsForRoles } from '@/lib/auth/permissions'
import { cookies } from 'next/headers'
import { Topbar } from '@/components/topbar'
import { Sidebar } from '@/components/sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('access_token')?.value

  if (!accessToken) {
    redirect('/login')
  }

  const payload = await verifyAccessToken(accessToken)
  if (!payload) {
    redirect('/login?reason=invalid_token')
  }

  const permissions = getPermissionsForRoles(payload.roles)

  const user = {
    userId: payload.sub,
    businessId: payload.biz,
    roles: payload.roles,
    permissions,
  }

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar user={user} accessTokenExpiresAt={payload.exp} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}

