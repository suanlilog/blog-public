'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import dayjs from 'dayjs'
import { motion } from 'motion/react'
import { INIT_DELAY } from '@/consts'
import ShortLineSVG from '@/svgs/short-line.svg'
import JuejinSVG from '@/svgs/juejin.svg'
import { useBlogIndex, type BlogIndexItem } from '@/hooks/use-blog-index'
import { useReadArticles } from '@/hooks/use-read-articles'
import { prefetchBlog } from '@/lib/load-blog'

type YearGroup = { year: string; items: BlogIndexItem[] }

function groupByYear(list: BlogIndexItem[]): YearGroup[] {
	const sorted = [...list].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
	const groups: YearGroup[] = []
	for (const item of sorted) {
		const year = dayjs(item.date).format('YYYY')
		const last = groups[groups.length - 1]
		if (last?.year === year) last.items.push(item)
		else groups.push({ year, items: [item] })
	}
	return groups
}

export default function BlogPage() {
	const { items, loading } = useBlogIndex()
	const { isRead } = useReadArticles()
	const groups = useMemo(() => groupByYear(items), [items])

	return (
		<div className='flex flex-col items-center gap-6 px-6 pt-24 pb-12'>
			{groups.map(group => {
				return (
					<motion.section
						key={group.year}
						initial={{ opacity: 0, y: 12 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ delay: INIT_DELAY / 2 }}
						className='card relative w-full max-w-[840px]'>
						<header className='mb-3 flex items-center justify-between gap-3'>
							<div className='flex items-baseline gap-3'>
								<h2 className='text-lg font-medium'>{group.year}</h2>
								<span className='text-secondary text-sm'>{group.items.length} 篇</span>
							</div>
						</header>

						<div>
							{group.items.map(it => {
								return (
									<Link
										href={`/blog/${it.slug}`}
										key={it.slug}
										onMouseEnter={() => prefetchBlog(it.slug)}
										className='group flex min-h-10 items-center gap-3 py-3 transition-colors'>
										<span className='text-secondary w-[44px] shrink-0 text-sm font-medium'>{dayjs(it.date).format('MM-DD')}</span>
										<div className='relative flex h-2 w-2 items-center justify-center'>
											<div className='bg-secondary group-hover:bg-brand h-[5px] w-[5px] rounded-full transition-all group-hover:h-4'></div>
											<ShortLineSVG className='absolute bottom-4' />
										</div>
										<div className='group-hover:text-brand flex-1 truncate text-sm font-medium transition-all group-hover:translate-x-2'>
											{it.title || it.slug}
											{isRead(it.slug) && <span className='text-secondary ml-2 text-xs'>[已读]</span>}
										</div>
										<div className='flex flex-wrap items-center gap-2 max-sm:hidden'>
											{(it.tags || []).map(t => (
												<span key={t} className='text-secondary text-sm'>
													#{t}
												</span>
											))}
										</div>
									</Link>
								)
							})}
						</div>
					</motion.section>
				)
			})}

			{items.length > 0 && (
				<a
					href='https://juejin.cn/user/2427311675422382/posts'
					target='_blank'
					rel='noreferrer'
					className='card text-secondary hover:text-brand static inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs transition-colors'>
					<JuejinSVG className='h-4 w-4' />
					更多
				</a>
			)}

			{!loading && items.length === 0 && <div className='text-secondary py-6 text-center text-sm'>暂无文章</div>}
			{loading && <div className='text-secondary py-6 text-center text-sm'>加载中...</div>}
		</div>
	)
}
