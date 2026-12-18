'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useAdminMode } from './use-admin-mode'

export function useEditPage({ onEnterEdit }: { onEnterEdit?: () => void } = {}) {
	const admin = useAdminMode()
	const [editing, setIsEditMode] = useState(false)
	const [isSaving, setIsSaving] = useState(false)

	function enterEditMode() {
		if (!admin) return
		setIsEditMode(true)
		onEnterEdit?.()
	}

	useEffect(() => {
		if (!admin || editing) return
		const handleKeyDown = (e: KeyboardEvent) => {
			if ((e.ctrlKey || e.metaKey) && e.key === ',') {
				e.preventDefault()
				enterEditMode()
			}
		}
		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [admin, editing, onEnterEdit])

	async function handleSaveClick(save: () => Promise<void>) {
		if (!admin || !editing || isSaving) return
		setIsSaving(true)
		try {
			await save()
			setIsEditMode(false)
			toast.success('已提交，部署后生效')
		} catch (error) {
			toast.error(error instanceof Error ? error.message : '保存失败，请重新登录后重试')
		} finally {
			setIsSaving(false)
		}
	}

	return { isEditMode: admin && editing, setIsEditMode, enterEditMode, isSaving, hideEditButton: !admin, handleSaveClick }
}
