'use server'

import { commitFiles, fileTreeItem } from '@/lib/github-commit'

export async function saveCategories(categories: string[]) {
	const unique = [...new Set(categories.map(category => category.trim()).filter(Boolean))]
	await commitFiles({
		message: '更新文章分类',
		prepare: async ctx => {
			const sha = await ctx.blobFromJson({ categories: unique }, 2)
			return { treeItems: [fileTreeItem('public/blogs/categories.json', sha)] }
		}
	})
}
