import { NextRequest, NextResponse } from 'next/server'
import { adminConfig, issueSession, SESSION_COOKIE, SESSION_SECONDS, STATE_COOKIE } from '@/lib/server/session'

export async function GET(request: NextRequest) {
	const config = adminConfig()
	if (!config) return new Response('尚未配置管理员登录', { status: 503 })
	const [state, verifier] = request.cookies.get(STATE_COOKIE)?.value.split('.') ?? []
	const params = request.nextUrl.searchParams
	const code = params.get('code')
	const finish = (error?: string) => {
		const response = NextResponse.redirect(new URL(error ? '/admin?error=' + error : '/admin', config.origin))
		response.headers.set('Cache-Control', 'no-store')
		response.headers.set('Referrer-Policy', 'no-referrer')
		response.cookies.set(STATE_COOKIE, '', { ...config.cookie, maxAge: 0 })
		if (!error) response.cookies.set(SESSION_COOKIE, issueSession(config), { ...config.cookie, maxAge: SESSION_SECONDS })
		return response
	}
	if (!code || !state || !verifier || params.get('state') !== state) return finish('state')

	try {
		const exchange = await fetch('https://github.com/login/oauth/access_token', {
			method: 'POST',
			headers: { Accept: 'application/json' },
			body: new URLSearchParams({
				client_id: config.clientId,
				client_secret: config.clientSecret,
				redirect_uri: config.callback,
				code,
				code_verifier: verifier
			}),
			cache: 'no-store'
		})
		if (!exchange.ok) return finish('oauth')
		const { access_token } = await exchange.json()
		if (!access_token) return finish('oauth')
		const user = await fetch('https://api.github.com/user', {
			headers: { Authorization: 'Bearer ' + access_token, 'User-Agent': 'blog-admin' },
			cache: 'no-store'
		})
		if (!user.ok) return finish('oauth')
		return String((await user.json()).id) === config.id ? finish() : finish('denied')
	} catch {
		return finish('oauth')
	}
}
