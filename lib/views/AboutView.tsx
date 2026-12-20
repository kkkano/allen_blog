import { MDXLayoutRenderer } from 'pliny/mdx-components'
import AuthorLayout from '@/layouts/AuthorLayout'
import { coreContent } from 'pliny/utils/contentlayer'
import { getLocalizedAuthor } from '@/lib/posts'
import type { Locale } from '@/lib/i18n'

export default function AboutView({ locale }: { locale: Locale }) {
  const author = getLocalizedAuthor(locale)
  const mainContent = coreContent(author)

  return (
    <AuthorLayout content={mainContent}>
      <MDXLayoutRenderer code={author.body.code} />
    </AuthorLayout>
  )
}
