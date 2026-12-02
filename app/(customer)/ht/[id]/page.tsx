import { Suspense } from 'react'
import HtDetailClient from './HtDetailClient'

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-10 text-center">Memuat detail unit...</div>}>
      <Content params={params} />
    </Suspense>
  )
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <HtDetailClient id={id} />
}