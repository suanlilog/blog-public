const { test } = require('node:test')
const assert = require('node:assert/strict')
const { NextRequest } = require('next/server')
const { runtime } = require('./test-runtime.cjs')

const origin = 'https://admin.example.com'
function setup(t) {
	const before = process.env
	process.env = {
		...before,
		ADMIN_ORIGIN: origin,
		ADMIN_GITHUB_ID: '1234',
		ADMIN_SESSION_SECRET: 's'.repeat(40),
		GITHUB_CLIENT_ID: 'demo',
		GITHUB_CLIENT_SECRET: 'test-secret'
	}
	t.after(() => {
		process.env = before
	})
	const request = { cookie: '', origin }
	const { load } = runtime({
		'next/headers': {
			cookies: async () => ({ get: () => ({ value: request.cookie }) }),
			headers: async () => new Headers({ origin: request.origin })
		}
	})
	return { request, load, session: load('src/lib/server/session.ts') }
}

test('未配置管理员、密钥过短、非本地明文来源都不能启用后台', t => {
	const { session } = setup(t)
	for (const [key, value] of [
		['ADMIN_ORIGIN', 'http://example.com'],
		['ADMIN_GITHUB_ID', ''],
		['ADMIN_SESSION_SECRET', 'short'],
		['GITHUB_CLIENT_SECRET', '']
	]) {
		const previous = process.env[key]
		process.env[key] = value
		assert.equal(session.adminConfig(), null)
		process.env[key] = previous
	}
})

test('登录签名绑定管理员、站点和有效期，跨站提交被拒绝', async t => {
	const { request, session } = setup(t)
	const config = session.adminConfig()
	const cookie = session.issueSession(config)
	assert.equal(session.validSession(config, cookie), true)
	assert.equal(session.validSession(config, cookie + 'x'), false)
	assert.equal(session.validSession({ ...config, id: '4321' }, cookie), false)
	assert.equal(session.validSession({ ...config, origin: 'https://other.example.com' }, cookie), false)
	request.cookie = cookie
	await session.requireAdminWrite()
	request.origin = 'https://other.example.com'
	await assert.rejects(session.requireAdminWrite())
	t.mock.method(Date, 'now', () => Number(cookie.split('.')[0]))
	assert.equal(await session.isAdmin(), false)
})

test('未登录时写入和删除不能请求 GitHub', async t => {
	const { load } = setup(t)
	const network = t.mock.method(global, 'fetch', async () => {
		throw Error('unexpected network access')
	})
	const actions = [
		() => load('src/app/(home)/services/push-site-content.ts').pushSiteContent({}, {}),
		() => load('src/app/about/services/push-about.ts').pushAbout({}),
		() => load('src/app/projects/services/push-projects.ts').pushProjects({ projects: [] }),
		() => load('src/app/snippets/services/push-snippets.ts').pushSnippets({ snippets: [] }),
		() => load('src/app/pictures/services/push-pictures.ts').pushPictures({ pictures: [] }),
		() => load('src/app/share/services/push-shares.ts').pushShares({ shares: [] }),
		() => load('src/app/blog/services/save-blog-edits.ts').saveCategories([]),
		() => load('src/app/write/services/push-blog.ts').pushBlog({ form: { slug: 'demo' } }),
		() => load('src/app/write/services/delete-blog.ts').deleteBlog('demo')
	]
	for (const action of actions) await assert.rejects(action, /管理员登录已失效/)
	assert.equal(network.mock.callCount(), 0)
})

test('GitHub 回调验证 state、PKCE 与允许的账号，退出清除会话', async t => {
	const { load, session } = setup(t)
	const oauth = load('src/app/api/auth/github/route.ts').GET()
	const url = new URL(oauth.headers.get('location'))
	const state = url.searchParams.get('state')
	const cookie = oauth.cookies.get(session.STATE_COOKIE)
	assert.ok(cookie.httpOnly && cookie.secure)
	assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
	const callback = load('src/app/api/auth/callback/route.ts').GET
	const run = s =>
		callback(
			new NextRequest(origin + '/api/auth/callback?code=test&state=' + s, {
				headers: { cookie: session.STATE_COOKIE + '=' + cookie.value }
			})
		)
	let id = 999
	const network = t.mock.method(global, 'fetch', async (endpoint, opts) => {
		if (endpoint.endsWith('/user')) return Response.json({ id })
		const challenge = require('node:crypto').createHash('sha256').update(opts.body.get('code_verifier')).digest('base64url')
		assert.equal(challenge, url.searchParams.get('code_challenge'))
		return Response.json({ access_token: 'test' })
	})
	assert.equal((await run('incorrect')).cookies.has(session.SESSION_COOKIE), false)
	assert.equal(network.mock.callCount(), 0)
	const denied = await run(state)
	assert.match(denied.headers.get('location'), /error=denied/)
	assert.equal(denied.cookies.has(session.SESSION_COOKIE), false)
	id = 1234
	const loggedIn = await run(state)
	const token = loggedIn.cookies.get(session.SESSION_COOKIE)
	assert.ok(token.secure && token.httpOnly && session.validSession(session.adminConfig(), token.value))
	const logout = load('src/app/api/auth/logout/route.ts').POST
	assert.equal(logout(new Request(origin, { method: 'POST' })).status, 403)
	assert.equal(logout(new Request(origin, { method: 'POST', headers: { origin } })).cookies.get(session.SESSION_COOKIE).maxAge, 0)
})

test('两仓库的可写路径独立，拒绝目录穿越、保留索引名和代码文件', () => {
	const { validatePaths, validateSlug } = runtime().load('src/lib/server/paths.ts')
	validatePaths(['src/config/card-styles.json', 'public/images/art/test.jpg'], true)
	validatePaths(['public/blogs/example/index.md', 'src/app/share/list.json'], false)
	assert.throws(() => validatePaths(['public/blogs/example/index.md'], true))
	assert.throws(() => validatePaths(['src/config/site-content.json'], false))
	assert.throws(() => validatePaths(['public/blogs/example/../../other'], false))
	assert.throws(() => validatePaths(['src/app/layout.tsx'], true))
	for (const slug of ['../file', 'index.json', 'a/b', '%2f', '..']) assert.throws(() => validateSlug(slug))
})
