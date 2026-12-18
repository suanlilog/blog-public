const siteFiles =
	/^(?:src\/config\/(?:site-content|card-styles)\.json|public\/(?:favicon\.png|images\/(?:avatar\.png|(?:art|background|social-buttons)\/[\w.-]+\.(?:png|jpe?g|webp|svg|gif|avif|ico))))$/i
const contentFiles =
	/^(?:src\/app\/(?:about|bloggers|pictures|projects|share|snippets)\/list\.json|public\/(?:blogs\/(?:index\.json|categories\.json|[^/]+\/.+)|images\/(?:pictures|project|share|blogger)\/[^/]+))$/

export function validateSlug(slug: string) {
	if (!slug || /[\\/\x00-\x1f?#%]/.test(slug) || slug.startsWith('.') || ['index.json', 'categories.json'].includes(slug)) {
		throw new Error('文章地址无效')
	}
}

export function validatePaths(paths: string[], site: boolean) {
	const allowed = site ? siteFiles : contentFiles
	for (const path of paths) {
		if (!allowed.test(path) || /[\\\x00-\x1f%?#]/.test(path) || path.split('/').some(part => !part || part.startsWith('.'))) {
			throw new Error('不允许修改该路径')
		}
	}
}
