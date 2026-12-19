import { Authors, allAuthors } from 'contentlayer/generated'
import { MDXLayoutRenderer } from 'pliny/mdx-components'
import AuthorLayout from '@/layouts/AuthorLayout'
import { coreContent } from 'pliny/utils/contentlayer'
import { genPageMetadata } from 'app/seo'
import { getLocale } from '@/lib/locale.server'

export const metadata = genPageMetadata({ title: 'About' })

export default async function Page() {
  const locale = await getLocale()
  const author = (
    locale === 'en'
      ? allAuthors.find((p) => p.slug === 'allen.en') || allAuthors.find((p) => p.slug === 'allen')
      : allAuthors.find((p) => p.slug === 'allen')
  ) as Authors
  const mainContent = coreContent(author)

  return (
    <>
      <AuthorLayout content={mainContent}>
        <MDXLayoutRenderer code={author.body.code} />
      </AuthorLayout>
    </>
  )
}
