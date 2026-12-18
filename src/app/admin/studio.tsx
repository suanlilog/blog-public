'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Settings2 } from 'lucide-react'
import Home from '@/app/(home)/page'
import ConfigDialog from '@/app/(home)/config-dialog'
import { useLayoutEditStore } from '@/app/(home)/stores/layout-edit-store'
import { ReaderLayout } from '@/layout'

const sections = { appearance: 'layout', themes: 'color', settings: 'profile' } as const

export function Studio({ section }: { section: keyof typeof sections }) {
	const [open, setOpen] = useState(true)
	const { editing, cancelEditing, saveEditing } = useLayoutEditStore()
	useEffect(
		() => () => {
			if (useLayoutEditStore.getState().editing) cancelEditing()
		},
		[cancelEditing]
	)

	function finishLayout(save: boolean) {
		if (save) saveEditing()
		else cancelEditing()
		setOpen(true)
	}

	return (
		<ReaderLayout preview>
			<Home />
			{!open && (
				<div className='fixed inset-x-0 bottom-5 z-50 mx-auto flex w-fit items-center gap-4 rounded-full bg-stone-900 px-5 py-3 text-sm text-white shadow-xl'>
					{editing ? (
						<>
							<button onClick={() => finishLayout(false)}>取消拖拽</button>
							<button onClick={() => finishLayout(true)}>完成排版，返回设置</button>
						</>
					) : (
						<>
							<a href='/admin' className='flex items-center gap-1'>
								<ArrowLeft size={15} />
								控制台
							</a>
							<button className='flex items-center gap-1' onClick={() => setOpen(true)}>
								<Settings2 size={15} />
								站点设置
							</button>
						</>
					)}
				</div>
			)}
			<ConfigDialog open={open} initialSection={sections[section]} onClose={() => setOpen(false)} />
		</ReaderLayout>
	)
}
