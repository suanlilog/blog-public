import { commitFiles, addHashedImage, fileTreeItem, type CommitContext } from '@/lib/github-commit'
import type { TreeItem } from '@/lib/github-client'
import { normalizeShare, validateShare, type Share } from '../types'
import type { MediaItem } from '@/components/media-upload-dialog'
import { toast } from 'sonner'

export type PushSharesParams = {
	shares: Share[]
	logoItems?: Map<string, MediaItem>
}

async function uploadLogos(
	ctx: CommitContext,
	shares: Share[],
	logoItems: Map<string, MediaItem> | undefined
): Promise<{ updatedShares: Share[]; treeItems: TreeItem[] }> {
	const treeItems: TreeItem[] = []
	const uploadedHashes = new Set<string>()
	let updatedShares = [...shares]

	if (!logoItems || logoItems.size === 0) {
		return { updatedShares, treeItems }
	}

	toast.info('正在上传图标...')
	for (const [url, logoItem] of logoItems.entries()) {
		if (logoItem.type !== 'file') continue

		const { publicPath, treeItem } = await addHashedImage(ctx, logoItem.file, 'images/share', uploadedHashes)
		if (treeItem) treeItems.push(treeItem)
		updatedShares = updatedShares.map(s => (s.url === url ? { ...s, logo: publicPath } : s))
	}

	return { updatedShares, treeItems }
}

export async function pushShares(params: PushSharesParams): Promise<Share[]> {
	const { logoItems } = params
	const shares = params.shares.map(normalizeShare)
	const urls = new Set<string>()
	for (const share of shares) {
		const error = validateShare(share)
		if (error) throw new Error(`${share.name || '未命名网站'}：${error}`)
		const url = new URL(share.url).href
		if (urls.has(url)) throw new Error(`网站地址重复：${share.url}`)
		urls.add(url)
	}

	const blobShares = shares.filter(s => s.logo.startsWith('blob:'))
	if (blobShares.length > 0) {
		const missing = blobShares.filter(s => !logoItems?.has(s.url))
		if (missing.length > 0) {
			throw new Error(`图标未上传完成：${missing.map(s => s.name).join('、')}`)
		}
	}

	return commitFiles<Share[]>({
		message: '更新分享列表',
		prepare: async ctx => {
			const { updatedShares, treeItems } = await uploadLogos(ctx, shares, logoItems)
			const sha = await ctx.blobFromJson(updatedShares)
			treeItems.push(fileTreeItem('src/app/share/list.json', sha))
			// 清空旧列表，避免已删除的博主在下次同步后重新出现。
			treeItems.push({ path: 'src/app/bloggers/list.json', mode: '100644', type: 'blob', content: '[]\n' })
			return { treeItems, result: updatedShares }
		}
	})
}
