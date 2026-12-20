import type { Metadata } from 'next'
import TagPostsView, { buildTagMetadata, getTagStaticParams } from '@/lib/views/TagPostsView'

export const dynamicParams = false

export function generateStaticParams() {
  return getTagStaticParams()
}

export async function generateMetadata(props: {
  params: Promise<{ tag: string }>
}): Promise<Metadata> {
  const { tag } = await props.params
  return buildTagMetadata(tag, 'zh')
}

export default async function TagPage(props: { params: Promise<{ tag: string }> }) {
  const { tag } = await props.params
  return <TagPostsView rawTag={tag} locale="zh" pageNumber={1} />
}
