'use client'

import { ReactNode, cloneElement, isValidElement } from 'react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { Permission } from '@/lib/auth/permissions'

interface PermGuardProps {
  require: Permission
  userPermissions: Permission[]
  children: ReactNode
  fallback?: ReactNode
  mode?: 'hide' | 'disable'
}

export function PermGuard({
  require,
  userPermissions,
  children,
  fallback,
  mode = 'disable',
}: PermGuardProps) {
  const hasPermission = userPermissions.includes(require)

  if (hasPermission) {
    return <>{children}</>
  }

  if (mode === 'hide') {
    return <>{fallback || null}</>
  }

  // Disable mode - wrap children and disable them
  const disabledChild = isValidElement(children)
    ? cloneElement(children as React.ReactElement, {
        disabled: true,
        className: `${(children as React.ReactElement).props?.className || ''} opacity-50 pointer-events-none`,
      })
    : children

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-block">{disabledChild}</span>
        </TooltipTrigger>
        <TooltipContent>
          <p>Requires {require}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

