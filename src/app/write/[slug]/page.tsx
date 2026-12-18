import { redirect } from 'next/navigation'

export default async function LegacyEdit({ params }: { params: Promise<{ slug: string }> }) {
	redirect('/admin/write/' + encodeURIComponent((await params).slug))
}
