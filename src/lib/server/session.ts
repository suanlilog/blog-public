import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies, headers } from 'next/headers'

export const SESSION_SECONDS = 8 * 60 * 60
export const SESSION_COOKIE = 'blog_admin'
export const STATE_COOKIE = 'blog_oauth'

export function adminConfig() {
	const { ADMIN_ORIGIN, ADMIN_GITHUB_ID, ADMIN_SESSION_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = process.env
	if (
		!ADMIN_ORIGIN ||
		!ADMIN_GITHUB_ID ||
		!/^[1-9]\d*$/.test(ADMIN_GITHUB_ID) ||
		!ADMIN_SESSION_SECRET ||
		ADMIN_SESSION_SECRET.length < 32 ||
		!GITHUB_CLIENT_ID ||
		!GITHUB_CLIENT_SECRET
	)
		return null
	let url: URL
	try {
		url = new URL(ADMIN_ORIGIN)
	} catch {
		return null
	}
	if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null
	return {
		origin: url.origin,
		id: ADMIN_GITHUB_ID,
		secret: ADMIN_SESSION_SECRET,
		clientId: GITHUB_CLIENT_ID,
		clientSecret: GITHUB_CLIENT_SECRET,
		callback: url.origin + '/api/auth/callback',
		cookie: { httpOnly: true, secure: url.protocol === 'https:', sameSite: 'lax' as const, path: '/' }
	}
}

export type AdminConfig = NonNullable<ReturnType<typeof adminConfig>>

function signature(config: AdminConfig, expires: string) {
	return createHmac('sha256', config.secret).update([config.origin, config.id, expires].join('|')).digest('base64url')
}

export function issueSession(config: AdminConfig) {
	const expires = String(Date.now() + SESSION_SECONDS * 1000)
	return expires + '.' + signature(config, expires)
}

export function validSession(config: AdminConfig, token?: string) {
	if (!token || !/^\d{13}\.[\w-]{43}$/.test(token)) return false
	const [expires, mac] = token.split('.')
	return Number(expires) > Date.now() && timingSafeEqual(Buffer.from(mac), Buffer.from(signature(config, expires)))
}

export async function isAdmin() {
	const config = adminConfig()
	return !!config && validSession(config, (await cookies()).get(SESSION_COOKIE)?.value)
}

// Server Actions can be invoked independently of the page that rendered them.
export async function requireAdminWrite() {
	const config = adminConfig()
	if (!config || (await headers()).get('origin') !== config.origin || !(await isAdmin())) throw new Error('管理员登录已失效，请重新登录')
}
