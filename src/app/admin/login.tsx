import { Github, ArrowLeft } from 'lucide-react'
import site from '@/config/site-content.json'

export function Login({ configured, error }: { configured: boolean; error?: string }) {
	const message = error === 'denied' ? '该 GitHub 账号没有管理权限。' : error === 'state' ? '登录请求已失效，请重试。' : 'GitHub 登录失败，请稍后重试。'
	return (
		<main className='admin-login'>
			<section>
				<img src='/images/avatar.png' width='64' height='64' alt='' className='mx-auto rounded-full' />
				<h1 className='mt-5 text-2xl font-bold'>{site.meta.title}</h1>
				<p className='mt-2 text-sm text-stone-500'>站点管理 · 仅限管理员</p>
				{configured ? (
					<>
						{error && (
							<p role='alert' className='mt-5 text-sm text-red-700'>
								{message}
							</p>
						)}
						<a
							className='mt-8 flex items-center justify-center gap-3 rounded-xl bg-stone-900 py-3 text-sm font-medium text-white hover:bg-stone-700'
							href='/api/auth/github'>
							<Github size={18} /> 使用 GitHub 登录
						</a>
					</>
				) : (
					<p className='mt-7 rounded-xl bg-orange-50 px-3 py-4 text-sm text-orange-900'>管理员登录尚未配置</p>
				)}
				<a href='/' className='mt-6 inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900'>
					<ArrowLeft size={15} />
					返回博客
				</a>
			</section>
		</main>
	)
}
