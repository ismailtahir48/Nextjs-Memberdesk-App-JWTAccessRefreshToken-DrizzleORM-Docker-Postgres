import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { authConfig } from '@/lib/auth/config'

export async function POST() {
  const cookieStore = await cookies()
  cookieStore.delete('access_token')
  cookieStore.delete(authConfig.refreshToken.cookieName)

  return NextResponse.json({ success: true })
}

