import Link from 'next/link'
import { ArrowRight, FileText, FolderGit2, Images, Link2, PenLine } from 'lucide-react'
import site from '@/config/site-content.json'
import posts from '../../../public/blogs/index.json'
import pictures from '@/app/pictures/list.json'
import projects from '@/app/projects/list.json'
import shares from '@/app/share/list.json'
import bloggers from '@/app/bloggers/list.json'
import { mergeLegacyBloggers, type Share, type LegacyBlogger } from '@/app/share/types'
import type { BlogIndexItem } from '@/app/blog/types'
import type { Picture } from '@/app/pictures/page'

const stats = [
	['文章', posts.length, 'posts', FileText],
	['照片', (pictures as Picture[]).reduce((count, p) => count + (p.images?.length || (p.image ? 1 : 0)), 0), 'pictures', Images],
	['项目', projects.length, 'projects', FolderGit2],
	['分享', mergeLegacyBloggers(shares as Share[], bloggers as LegacyBlogger[]).length, 'share', Link2]
] as const

export function Dashboard() {
	const latest = [...(posts as BlogIndexItem[])].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5)
	const publishingReady = !!(process.env.GITHUB_APP_PRIVATE_KEY && (process.env.GITHUB_APP_ID || process.env.NEXT_PUBLIC_GITHUB_APP_ID))
	return (
		<div className='admin-body'>
			<div className='admin-welcome'>
				<div>
					<h2 className='text-2xl font-semibold'>你好，{site.meta.username}</h2>
					<p className='mt-2 text-sm text-stone-600'>{site.meta.description}</p>
				</div>
				<Link className='admin-primary' href='/admin/write'>
					<PenLine size={16} />
					写文章
				</Link>
			</div>
			{!publishingReady && (
				<p role='status' className='rounded-xl bg-amber-50 p-4 text-sm text-amber-900'>
					尚未配置 GitHub App 发布凭据，暂时无法保存到仓库。
				</p>
			)}
			<div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
				{stats.map(([label, count, key, Icon]) => (
					<Link href={'/admin/' + key} key={key} className='admin-panel hover:border-amber-300'>
						<div className='flex items-center justify-between text-sm text-stone-500'>
							{label}
							<Icon size={18} />
						</div>
						<p className='mt-3 text-3xl font-semibold tabular-nums'>{count}</p>
					</Link>
				))}
			</div>
			<section className='admin-panel'>
				<div className='mb-3 flex items-center justify-between'>
					<h2 className='font-semibold'>最近文章</h2>
					<Link className='flex items-center gap-1 text-sm text-stone-500' href='/admin/posts'>
						全部文章
						<ArrowRight size={14} />
					</Link>
				</div>
				{latest.map(post => (
					<Link className='admin-row' key={post.slug} href={'/admin/write/' + encodeURIComponent(post.slug)}>
						<span className='flex-1 truncate'>{post.title || post.slug}</span>
						<time className='text-xs text-stone-500'>{post.date?.slice(0, 10)}</time>
						<PenLine size={15} />
					</Link>
				))}
				{!latest.length && <p className='py-8 text-center text-sm text-stone-500'>暂无文章</p>}
			</section>
		</div>
	)
}
