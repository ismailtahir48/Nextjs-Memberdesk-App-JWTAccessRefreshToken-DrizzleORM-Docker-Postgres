'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { SessionTimer } from '@/components/session-timer'
import { RoleBadgeList } from '@/components/role-badge'
import { LogOut, RefreshCw } from 'lucide-react'
import { useToast } from '@/components/ui/toast'

interface TopbarProps {
  user: {
    userId: string
    businessId: string
    roles: string[]
    permissions: string[]
  }
  accessTokenExpiresAt: number
}

export function Topbar({ user, accessTokenExpiresAt }: TopbarProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
      })

      if (response.ok) {
        addToast('Access token refreshed', 'success')
        router.refresh()
      } else {
        addToast('Refresh failed', 'error')
        router.push('/login?reason=refresh_failed')
      }
    } catch (error) {
      addToast('Refresh failed', 'error')
      router.push('/login?reason=refresh_failed')
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  // Auto-refresh when token expires
  useEffect(() => {
    const now = Math.floor(Date.now() / 1000)
    const timeUntilExpiry = accessTokenExpiresAt - now

    if (timeUntilExpiry <= 0) {
      handleRefresh()
    } else if (timeUntilExpiry <= 60) {
      // Refresh when less than 60 seconds remaining
      const timer = setTimeout(() => {
        handleRefresh()
      }, (timeUntilExpiry - 10) * 1000) // Refresh 10 seconds before expiry

      return () => clearTimeout(timer)
    }
  }, [accessTokenExpiresAt])

  return (
    <div className="border-b bg-background">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold">MemberDesk</h1>
            <div className="text-sm text-muted-foreground">
              Business: {user.businessId.slice(0, 8)}...
            </div>
          </div>

          <div className="flex items-center gap-4">
            <RoleBadgeList roles={user.roles} />
            <SessionTimer expiresAt={accessTokenExpiresAt} onRefresh={handleRefresh} />
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Button size="sm" variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

