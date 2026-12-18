'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PenLine, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useBlogIndex } from '@/hooks/use-blog-index'
import { useCategories } from '@/hooks/use-categories'
import { deleteBlog } from '@/app/write/services/delete-blog'
import { saveCategories } from '@/app/blog/services/save-blog-edits'

export function Posts() {
	const { items, loading, error } = useBlogIndex()
	const [query, setQuery] = useState('')
	const [selected, setSelected] = useState<string[]>([])
	const [deleted, setDeleted] = useState<string[]>([])
	const [busy, setBusy] = useState(false)
	const filtered = items.filter(
		item =>
			!deleted.includes(item.slug) && [item.slug, item.title, item.category, ...(item.tags || [])].join(' ').toLowerCase().includes(query.trim().toLowerCase())
	)
	async function remove() {
		if (!selected.length || !confirm('确定删除所选的 ' + selected.length + ' 篇文章及其附件吗？')) return
		setBusy(true)
		try {
			await deleteBlog(selected)
			setDeleted([...deleted, ...selected])
			setSelected([])
			toast.success('删除已提交，部署后生效')
		} catch {
			toast.error('删除失败，请检查登录状态与仓库权限')
		} finally {
			setBusy(false)
		}
	}
	return (
		<div className='admin-body'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<input
					type='search'
					className='min-w-0 flex-1 rounded-xl border bg-white px-4 py-3 text-sm'
					aria-label='搜索文章'
					placeholder='搜索标题、分类或标签'
					value={query}
					onChange={e => {
						setQuery(e.target.value)
						setSelected([])
					}}
					disabled={busy}
				/>
				<Link className='admin-primary' href='/admin/write'>
					<PenLine size={16} />
					写文章
				</Link>
			</div>
			<section className='admin-panel'>
				<div className='mb-4 flex items-center justify-between text-sm'>
					<label className='flex items-center gap-3'>
						<input
							type='checkbox'
							disabled={!filtered.length || busy}
							checked={!!filtered.length && selected.length === filtered.length}
							onChange={e => setSelected(e.target.checked ? filtered.map(post => post.slug) : [])}
						/>
						全选 · 共 {filtered.length} 篇
					</label>
					<button className='flex items-center gap-1 text-red-700 disabled:text-stone-400' onClick={remove} disabled={!selected.length || busy}>
						<Trash2 size={15} />
						{busy ? '删除中…' : '删除所选 (' + selected.length + ')'}
					</button>
				</div>
				{filtered.map(post => (
					<div key={post.slug} className='admin-row'>
						<input
							type='checkbox'
							aria-label={'选择 ' + post.title}
							disabled={busy}
							checked={selected.includes(post.slug)}
							onChange={e => setSelected(e.target.checked ? [...selected, post.slug] : selected.filter(s => s !== post.slug))}
						/>
						<Link className='min-w-0 flex-1 truncate font-medium' href={'/admin/write/' + encodeURIComponent(post.slug)}>
							{post.title || post.slug}
						</Link>
						{post.hidden && <span className='text-xs text-stone-500'>已隐藏</span>}
						<time className='hidden text-xs text-stone-500 sm:block'>{post.date?.slice(0, 10)}</time>
						<Link className='text-amber-900' href={'/admin/write/' + encodeURIComponent(post.slug)}>
							编辑
						</Link>
					</div>
				))}
				{!filtered.length && (
					<p className='py-10 text-center text-sm text-stone-500'>
						{loading ? '加载中…' : error ? '读取失败，请刷新重试' : query ? '没有匹配的文章' : '暂无文章'}
					</p>
				)}
			</section>
		</div>
	)
}

export function Categories() {
	const { categories, loading, error } = useCategories()
	const [changes, setChanges] = useState<string[] | null>(null)
	const [input, setInput] = useState('')
	const [busy, setBusy] = useState(false)
	const list = changes ?? categories
	async function save() {
		setBusy(true)
		try {
			await saveCategories(list)
			toast.success('分类已提交，部署后生效')
		} catch {
			toast.error('保存失败，请检查登录状态与仓库权限')
		} finally {
			setBusy(false)
		}
	}
	return (
		<div className='admin-body'>
			<section className='admin-panel space-y-6'>
				<h2 className='font-semibold'>写作时可选的分类</h2>
				<p className='text-sm text-stone-500'>移除选项会保留已发布文章的原有分类。</p>
				{error ? (
					<p role='alert'>分类加载失败，请刷新重试。</p>
				) : loading ? (
					<p>加载中…</p>
				) : (
					<>
						<form
							className='flex gap-3'
							onSubmit={e => {
								e.preventDefault()
								const name = input.trim()
								if (!name || list.includes(name)) return toast.error('请输入新的分类名称')
								setChanges([...list, name])
								setInput('')
							}}>
							<input
								className='min-w-0 flex-1 rounded-xl border px-4 text-sm'
								value={input}
								onChange={e => setInput(e.target.value)}
								placeholder='新分类名称'
								aria-label='新分类名称'
							/>
							<button className='admin-primary' disabled={busy}>
								添加
							</button>
						</form>
						<div className='flex flex-wrap gap-3'>
							{list.map(name => (
								<button
									key={name}
									disabled={busy}
									onClick={() => setChanges(list.filter(c => c !== name))}
									aria-label={'移除 ' + name}
									className='flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-sm text-amber-900'>
									{name}
									<X size={14} />
								</button>
							))}
						</div>
						<button onClick={save} disabled={busy || !changes} className='admin-primary'>
							{busy ? '保存中…' : '保存分类'}
						</button>
					</>
				)}
			</section>
		</div>
	)
}
