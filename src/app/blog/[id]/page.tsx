'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import dayjs from 'dayjs'
import { BlogPreview } from '@/components/blog-preview'
import { getCachedBlog, loadBlog, type BlogConfig } from '@/lib/load-blog'
import { useReadArticles } from '@/hooks/use-read-articles'
import { useBlogIndex } from '@/hooks/use-blog-index'

const LiquidGrass = dynamic(() => import('./liquid-grass'), { ssr: false })

export default function Page() {
	const params = useParams() as { id?: string | string[] }
	const slug = Array.isArray(params?.id) ? params.id[0] : params?.id || ''
	const { markAsRead } = useReadArticles()
	const { items: allBlogs } = useBlogIndex()

	const cached = slug ? getCachedBlog(slug) : undefined
	const [blog, setBlog] = useState<{ config: BlogConfig; markdown: string; cover?: string } | null>(cached ?? null)
	const [error, setError] = useState<string | null>(null)
	const [loading, setLoading] = useState<boolean>(!cached)

	useEffect(() => {
		let cancelled = false
		async function run() {
			if (!slug) return
			const hit = getCachedBlog(slug)
			if (hit) {
				setBlog(hit)
				setError(null)
				setLoading(false)
				markAsRead(slug)
				return
			}
			try {
				setLoading(true)
				const blogData = await loadBlog(slug)

				if (!cancelled) {
					setBlog(blogData)
					setError(null)
					markAsRead(slug)
				}
			} catch (e: any) {
				if (!cancelled) setError(e?.message || '加载失败')
			} finally {
				if (!cancelled) setLoading(false)
			}
		}
		run()
		return () => {
			cancelled = true
		}
	}, [slug, markAsRead])

	const { prevPost, nextPost } = useMemo(() => {
		if (!slug || allBlogs.length === 0) return { prevPost: null, nextPost: null }
		const sorted = [...allBlogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
		const idx = sorted.findIndex(item => item.slug === slug)
		if (idx === -1) return { prevPost: null, nextPost: null }
		const newer = idx > 0 ? sorted[idx - 1] : null
		const older = idx < sorted.length - 1 ? sorted[idx + 1] : null
		return {
			prevPost: newer ? { slug: newer.slug, title: newer.title || newer.slug } : null,
			nextPost: older ? { slug: older.slug, title: older.title || older.slug } : null
		}
	}, [allBlogs, slug])

	const title = useMemo(() => (blog?.config.title ? blog.config.title : slug), [blog?.config.title, slug])
	const date = useMemo(() => dayjs(blog?.config.date).format('YYYY年 M月 D日'), [blog?.config.date])
	const tags = blog?.config.tags || []

	if (!slug) {
		return <div className='text-secondary flex h-full items-center justify-center text-sm'>无效的链接</div>
	}

	if (loading) {
		return null
	}

	if (error) {
		return <div className='flex h-full items-center justify-center text-sm text-red-500'>{error}</div>
	}

	if (!blog) {
		return <div className='text-secondary flex h-full items-center justify-center text-sm'>文章不存在</div>
	}

	const siteOrigin = typeof window !== 'undefined' ? window.location.origin : ''

	return (
		<>
			<BlogPreview
				markdown={blog.markdown}
				title={title}
				tags={tags}
				date={date}
				summary={blog.config.summary}
				cover={blog.cover ? (blog.cover.startsWith('http') ? blog.cover : `${siteOrigin}${blog.cover}`) : undefined}
				slug={slug}
				attachments={blog.config.attachments}
				prevPost={prevPost}
				nextPost={nextPost}
			/>

			{slug === 'liquid-grass' && <LiquidGrass />}
		</>
	)
}
