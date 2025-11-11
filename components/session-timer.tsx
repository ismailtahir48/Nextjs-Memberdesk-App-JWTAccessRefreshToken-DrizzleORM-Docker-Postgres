'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Clock } from 'lucide-react'

interface SessionTimerProps {
  expiresAt: number // Unix timestamp in seconds
  onRefresh: () => Promise<void>
}

export function SessionTimer({ expiresAt, onRefresh }: SessionTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    const updateTimer = () => {
      const now = Math.floor(Date.now() / 1000)
      const remaining = Math.max(0, expiresAt - now)
      setTimeRemaining(remaining)
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)

    return () => clearInterval(interval)
  }, [expiresAt])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setIsRefreshing(false)
    }
  }

  const minutes = Math.floor(timeRemaining / 60)
  const seconds = timeRemaining % 60
  const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`

  // Color based on time remaining
  const getColor = () => {
    if (timeRemaining === 0) return 'destructive'
    if (timeRemaining < 60) return 'destructive'
    if (timeRemaining < 300) return 'secondary' // 5 minutes
    return 'default'
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant={getColor()} className="gap-1">
        <Clock className="h-3 w-3" />
        {timeString}
      </Badge>
      <Button
        size="sm"
        variant="outline"
        onClick={handleRefresh}
        disabled={isRefreshing}
      >
        {isRefreshing ? 'Refreshing...' : 'Refresh'}
      </Button>
    </div>
  )
}

