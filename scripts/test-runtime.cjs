const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const root = path.resolve(__dirname, '..')
// 执行真实 TS/TSX 模块；替换浏览器环境、React hooks 和外部 API。
// 这些检查验证事件与数据流，不会提交 GitHub，也不代替浏览器布局检查。
function runtime(extra = {}) {
	let current
	const toastErrors = []
	const mocks = {
		react: {
			Suspense: 'suspense',
			useState(initial) {
				const host = current
				const slot = host.cursor++
				if (!(slot in host.states)) host.states[slot] = typeof initial === 'function' ? initial() : initial
				return [
					host.states[slot],
					value => {
						host.states[slot] = typeof value === 'function' ? value(host.states[slot]) : value
					}
				]
			},
			useRef(initial) {
				const host = current
				const slot = host.cursor++
				if (!(slot in host.states)) host.states[slot] = { current: initial }
				return host.states[slot]
			},
			useEffect() {}
		},
		'motion/react': { motion: { div: 'div', button: 'button' } },
		'next/navigation': { useSearchParams: () => new URLSearchParams() },
		sonner: { toast: { error: message => toastErrors.push(message), info() {}, success() {} } },
		'lucide-react': { Plus: () => null },
		'@/components/dialog-modal': { DialogModal: 'dialog' },
		'@/components/editable-star-rating': () => null,
		'@/components/star-rating': () => null,
		'@/hooks/use-size': { useSize: () => ({ maxSM: false }) },
		'@/lib/utils': { cn: (...values) => values.filter(Boolean).join(' '), getFileExt: filename => path.extname(filename) },
		'./logo-upload-dialog': function LogoUploadDialog() {},
		'server-only': {},
		'@/hooks/use-admin-mode': { useAdminMode: () => true },
		'@/stores/config-store': { useConfigStore: () => ({ siteContent: {} }) },
		...extra
	}
	const cache = new Map()
	function load(filename) {
		const absolute = path.resolve(root, filename)
		if (cache.has(absolute)) return cache.get(absolute).exports
		const module = { exports: {} }
		cache.set(absolute, module)
		const source = fs.readFileSync(absolute, 'utf8')
		if (absolute.endsWith('.json')) {
			module.exports = JSON.parse(source)
			return module.exports
		}
		const output = ts.transpileModule(source, {
			compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2020 }
		}).outputText
		function localRequire(id) {
			if (Object.hasOwn(mocks, id)) return mocks[id]
			if (!id.startsWith('.') && !id.startsWith('@/')) return require(id)
			const target = id.startsWith('@/') ? path.join(root, 'src', id.slice(2)) : path.resolve(path.dirname(absolute), id)
			const resolved = ['', '.ts', '.tsx', '.json'].map(ext => target + ext).find(file => fs.existsSync(file) && fs.statSync(file).isFile())
			if (!resolved) throw new Error('Cannot resolve ' + id)
			return load(resolved)
		}
		vm.runInThisContext('(function(require,module,exports){\n' + output + '\n})', { filename: absolute })(localRequire, module, module.exports)
		return module.exports
	}
	function mount(Component, props) {
		const host = { states: [], cursor: 0 }
		return {
			render() {
				current = host
				host.cursor = 0
				return Component(props)
			}
		}
	}
	return { load, mount, toastErrors }
}

module.exports = { runtime }
