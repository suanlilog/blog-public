'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import {
	ArrowUpRight,
	FileText,
	FolderGit2,
	Images,
	LayoutDashboard,
	LayoutGrid,
	Link2,
	LogOut,
	Menu,
	NotebookPen,
	Palette,
	Quote,
	Settings,
	Tags,
	User,
	X
} from 'lucide-react'
import { AdminMode } from '@/hooks/use-admin-mode'
import site from '@/config/site-content.json'

const groups = [
	{ title: '', links: [['', '控制台', LayoutDashboard]] },
	{
		title: '文章管理',
		links: [
			['posts', '文章列表', FileText],
			['write', '写文章', NotebookPen],
			['categories', '分类管理', Tags]
		]
	},
	{
		title: '内容管理',
		links: [
			['pictures', '相册管理', Images],
			['projects', '项目管理', FolderGit2],
			['share', '网站分享', Link2],
			['snippets', '句子管理', Quote],
			['about', '关于页面', User]
		]
	},
	{
		title: '外观管理',
		links: [
			['appearance', '首页装修', LayoutGrid],
			['themes', '主题设置', Palette],
			['settings', '站点设置', Settings]
		]
	}
] as const

export function AdminShell({ section, children }: { section: string; children: ReactNode }) {
	const [open, setOpen] = useState(false)
	const title = groups.flatMap(group => [...group.links]).find(([key]) => key === section)?.[1]
	return (
		<AdminMode.Provider value={true}>
			<div className='admin-shell'>
				{open && <button className='fixed inset-0 z-30 bg-black/20 md:hidden' aria-label='关闭菜单' onClick={() => setOpen(false)} />}
				<aside data-open={open}>
					<Link className='flex items-center gap-3 px-3 pt-1 pb-6' href='/admin'>
						<img src='/images/avatar.png' alt='' width='36' height='36' className='rounded-full' />
						<span className='font-bold'>{site.meta.title}</span>
					</Link>
					<nav className='flex-1' aria-label='后台导航'>
						{groups.map(group => (
							<div key={group.title}>
								{group.title && <h2>{group.title}</h2>}
								{group.links.map(([key, label, Icon]) => (
									<Link
										key={key}
										className='admin-item'
										href={key ? '/admin/' + key : '/admin'}
										onClick={() => setOpen(false)}
										aria-current={section === key ? 'page' : undefined}>
										<Icon size={17} />
										{label}
									</Link>
								))}
							</div>
						))}
					</nav>
					<form className='mt-6 border-t border-stone-200 pt-3' action='/api/auth/logout' method='post'>
						<button className='admin-item w-full' type='submit'>
							<LogOut size={17} />
							退出登录
						</button>
					</form>
				</aside>
				<div className='min-w-0'>
					<header className='admin-header'>
						<button className='md:hidden' onClick={() => setOpen(!open)} aria-label='打开菜单' aria-expanded={open}>
							{open ? <X /> : <Menu />}
						</button>
						<h1 className='flex-1 text-lg font-semibold'>{title}</h1>
						<a className='flex items-center gap-1 text-sm text-stone-600 hover:text-amber-900' href='/' target='_blank' rel='noopener noreferrer'>
							访问前台
							<ArrowUpRight size={16} />
						</a>
					</header>
					<main className='relative min-h-[calc(100dvh-68px)]'>{children}</main>
				</div>
			</div>
		</AdminMode.Provider>
	)
}
