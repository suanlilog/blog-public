import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { toast } from 'sonner'
import { pushBlog } from '../services/push-blog'
import { deleteBlog } from '../services/delete-blog'
import { useWriteStore } from '../stores/write-store'
import { invalidateBlogCache } from '@/lib/load-blog'

export function usePublish() {
	const router = useRouter()
	const { loading, setLoading, form, cover, images, attachments, mode, originalSlug, clearDraft } = useWriteStore()

	const onPublish = useCallback(async () => {
		if (!form.slug.trim()) return toast.error('请先在文章设置中填写链接标识')
		try {
			setLoading(true)
			await pushBlog({
				form,
				cover,
				images,
				attachments,
				mode,
				originalSlug
			})

			invalidateBlogCache(originalSlug || form.slug)
			if (mode === 'create') {
				clearDraft()
			}
			const successMsg = mode === 'edit' ? '更新成功' : '发布成功'
			toast.success(successMsg)
		} catch (err: any) {
			console.error(err)
			toast.error(err?.message || '操作失败')
		} finally {
			setLoading(false)
		}
	}, [form, cover, images, attachments, mode, originalSlug, setLoading, clearDraft])

	const onDelete = useCallback(async () => {
		const targetSlug = originalSlug || form.slug
		if (!targetSlug) {
			toast.error('缺少 slug，无法删除')
			return
		}
		try {
			setLoading(true)
			await deleteBlog(targetSlug)
			invalidateBlogCache(targetSlug)
			toast.success('删除已提交，部署后生效')
			router.push('/admin/posts')
		} catch (err: any) {
			console.error(err)
			toast.error(err?.message || '删除失败')
		} finally {
			setLoading(false)
		}
	}, [form.slug, originalSlug, setLoading, router])

	return {
		loading,
		onPublish,
		onDelete
	}
}
