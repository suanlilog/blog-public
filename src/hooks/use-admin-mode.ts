'use client'

import { createContext, useContext } from 'react'

// Only controls shared UI. Write access is verified separately on the server.
export const AdminMode = createContext(false)
export function useAdminMode() {
	return useContext(AdminMode)
}
