import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { adminConfig, isAdmin } from '@/lib/server/session'
import { validateSlug } from '@/lib/server/paths'
import { AdminShell } from '../shell'
import { Login } from '../login'
import { Dashboard } from '../dashboard'
import { Posts, Categories } from '../posts'
import { Studio } from '../studio'
import NewPost from '@/app/write/new-post'
import EditPost from '@/app/write/edit-post'
import About from '@/app/about/page'
import Pictures from '@/app/pictures/page'
import Projects from '@/app/projects/page'
import Share from '@/app/share/page'
import Snippets from '@/app/snippets/page'
import '../admin.css'

export const metadata: Metadata = {
	title: '管理后台',
	robots: { index: false, follow: false, nocache: true }
}
export const dynamic = 'force-dynamic'

type Props = {
	params: Promise<{ path?: string[] }>
	searchParams: Promise<{ error?: string }>
}

export default async function AdminPage({ params, searchParams }: Props) {
	if (!(await isAdmin())) return <Login configured={!!adminConfig()} error={(await searchParams).error} />

	const { path = [] } = await params
	const [section = '', slug] = path
	if (path.length > 2 || (slug && section !== 'write')) notFound()
	if (slug) {
		try {
			validateSlug(slug)
		} catch {
			notFound()
		}
	}

	if (section === 'appearance' || section === 'themes' || section === 'settings') {
		return <Studio section={section} />
	}
	const pages = {
		'': <Dashboard />,
		posts: <Posts />,
		write: slug ? <EditPost slug={slug} key={slug} /> : <NewPost />,
		categories: <Categories />,
		pictures: <Pictures />,
		projects: <Projects />,
		share: <Share />,
		snippets: <Snippets />,
		about: <About />
	}
	if (!Object.hasOwn(pages, section)) notFound()
	return <AdminShell section={section}>{pages[section as keyof typeof pages]}</AdminShell>
}
