import { NextResponse } from 'next/server'
import { adminConfig, SESSION_COOKIE, STATE_COOKIE } from '@/lib/server/session'

export function POST(request: Request) {
	const config = adminConfig()
	if (!config || request.headers.get('origin') !== config.origin) return new Response(null, { status: 403 })
	const response = NextResponse.redirect(new URL('/', config.origin), 303)
	for (const cookie of [SESSION_COOKIE, STATE_COOKIE]) response.cookies.set(cookie, '', { ...config.cookie, maxAge: 0 })
	return response
}
