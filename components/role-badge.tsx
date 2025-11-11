'use client'

import { Badge } from '@/components/ui/badge'

interface RoleBadgeListProps {
  roles: string[]
}

export function RoleBadgeList({ roles }: RoleBadgeListProps) {
  const roleColors: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    owner: 'destructive',
    manager: 'default',
    cashier: 'secondary',
    auditor: 'outline',
    member: 'outline',
  }

  return (
    <div className="flex gap-1 flex-wrap">
      {roles.map((role) => (
        <Badge key={role} variant={roleColors[role] || 'outline'}>
          {role}
        </Badge>
      ))}
    </div>
  )
}

