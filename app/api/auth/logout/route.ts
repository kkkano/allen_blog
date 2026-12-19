import { ADMIN_SESSION_COOKIE, adminSessionOptions, revokeAdminSession } from '@/lib/adminAuth'
import { isSameOrigin } from '@/lib/requestValidation'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })
  try {
    await revokeAdminSession()
    const response = NextResponse.json({ loggedOut: true })
    response.cookies.set(ADMIN_SESSION_COOKIE, '', {
      ...adminSessionOptions(new URL(request.url).protocol === 'https:'),
      maxAge: 0,
    })
    return response
  } catch {
    return NextResponse.json({ error: '退出失败，请重试。' }, { status: 503 })
  }
}
