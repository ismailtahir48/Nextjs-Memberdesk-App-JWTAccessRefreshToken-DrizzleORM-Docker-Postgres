'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { RolesDialog } from '@/components/roles-dialog'
import { Plus } from 'lucide-react'

export function ManageRolesButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-2" />
        Create Role
      </Button>
      <RolesDialog open={open} onOpenChange={setOpen} />
    </>
  )
}

