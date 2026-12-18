import 'server-only'

import { readTextFileFromRepo } from '@/lib/github-client'

import type { BlogIndexItem } from '@/app/blog/types'

export type { BlogIndexItem } from '@/app/blog/types'

async function readIndex(token: string, owner: string, repo: string, branch: string): Promise<BlogIndexItem[]> {
	const text = await readTextFileFromRepo(token, owner, repo, 'public/blogs/index.json', branch)
	if (text === null) throw new Error('无法读取当前文章索引')
	const list = JSON.parse(text)
	if (!Array.isArray(list)) throw new Error('文章索引无效')
	return list
}

export async function prepareBlogsIndex(token: string, owner: string, repo: string, item: BlogIndexItem, branch: string): Promise<string> {
	const list = await readIndex(token, owner, repo, branch)
	const map = new Map<string, BlogIndexItem>(list.map(i => [i.slug, i]))
	map.set(item.slug, item)
	const next = Array.from(map.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''))
	return JSON.stringify(next, null, 2)
}

export async function removeBlogsFromIndex(token: string, owner: string, repo: string, slugs: string[], branch: string): Promise<string> {
	const list = await readIndex(token, owner, repo, branch)
	const slugSet = new Set(slugs.filter(Boolean))
	if (slugSet.size === 0) {
		return JSON.stringify(list, null, 2)
	}
	const next = list.filter(item => !slugSet.has(item.slug))
	return JSON.stringify(next, null, 2)
}
