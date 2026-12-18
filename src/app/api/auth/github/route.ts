import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { adminConfig, STATE_COOKIE } from '@/lib/server/session'

export function GET() {
	const config = adminConfig()
	if (!config) return new Response('尚未配置管理员登录', { status: 503 })
	const state = randomBytes(32).toString('base64url')
	const verifier = randomBytes(32).toString('base64url')
	const url = new URL('https://github.com/login/oauth/authorize')
	url.search = new URLSearchParams({
		client_id: config.clientId,
		redirect_uri: config.callback,
		state,
		code_challenge: createHash('sha256').update(verifier).digest('base64url'),
		code_challenge_method: 'S256'
	}).toString()
	const response = NextResponse.redirect(url)
	response.cookies.set(STATE_COOKIE, state + '.' + verifier, { ...config.cookie, maxAge: 600 })
	response.headers.set('Cache-Control', 'no-store')
	return response
}
