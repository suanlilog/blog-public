import 'server-only'
import type { GitHubConfig } from '@/consts'
import { createInstallationToken, getInstallationId, signAppJwt } from './github-client'
import { requireAdminWrite } from './server/session'

export async function getAuthToken(config: GitHubConfig) {
	await requireAdminWrite()
	const key = process.env.GITHUB_APP_PRIVATE_KEY?.replace(/\\n/g, '\n')
	if (!key || !config.APP_ID || config.APP_ID === '-') throw new Error('未配置 GitHub App')
	const jwt = signAppJwt(config.APP_ID, key)
	const installation = await getInstallationId(jwt, config.OWNER, config.REPO)
	return createInstallationToken(jwt, installation, config.REPO)
}
