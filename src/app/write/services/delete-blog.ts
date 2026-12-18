'use server'

import { validateSlug } from '@/lib/server/paths'
import { commitFiles, fileTreeItem } from '@/lib/github-commit'
import { listRepoFilesRecursive, type TreeItem } from '@/lib/github-client'
import { removeBlogsFromIndex } from '@/lib/blog-index'

export async function deleteBlog(input: string | string[]) {
	const slugs = [...new Set(Array.isArray(input) ? input : [input])]
	if (!slugs.length) throw new Error('请选择要删除的文章')
	slugs.forEach(validateSlug)
	await commitFiles({
		message: '删除文章: ' + slugs.join(', '),
		prepare: async ctx => {
			const treeItems: TreeItem[] = []
			for (const slug of slugs) {
				const files = await listRepoFilesRecursive(ctx.token, ctx.owner, ctx.repo, 'public/blogs/' + slug, ctx.branch)
				if (!files.length) throw new Error('文章不存在或已删除')
				for (const path of files) treeItems.push(fileTreeItem(path, null))
			}
			const indexJson = await removeBlogsFromIndex(ctx.token, ctx.owner, ctx.repo, slugs, ctx.branch)
			treeItems.push(fileTreeItem('public/blogs/index.json', await ctx.blobFromText(indexJson)))
			return { treeItems }
		}
	})
}
