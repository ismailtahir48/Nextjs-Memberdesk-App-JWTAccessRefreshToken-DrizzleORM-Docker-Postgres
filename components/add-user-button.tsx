'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { AddUserDialog } from '@/components/add-user-dialog'
import { User } from 'lucide-react'

export function AddUserButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <User className="h-4 w-4 mr-2" />
        Add User
      </Button>
      <AddUserDialog open={open} onOpenChange={setOpen} />
    </>
  )
}

