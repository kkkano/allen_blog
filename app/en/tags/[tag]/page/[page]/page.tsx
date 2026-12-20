import TagPostsView, { getTagPageStaticParams } from '@/lib/views/TagPostsView'

export const dynamicParams = false

export function generateStaticParams() {
  return getTagPageStaticParams()
}

export default async function TagPage(props: { params: Promise<{ tag: string; page: string }> }) {
  const { tag, page } = await props.params
  return <TagPostsView rawTag={tag} locale="en" pageNumber={parseInt(page, 10)} />
}
