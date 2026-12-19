import { getAdminSession } from '@/lib/adminAuth'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const session = await getAdminSession()
    return NextResponse.json(
      { authenticated: Boolean(session) },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch {
    return NextResponse.json({ error: '暂时无法检查登录状态。' }, { status: 503 })
  }
}
