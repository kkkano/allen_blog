import dynamic from 'next/dynamic'
import TOCInline, { type TOCInlineProps } from 'pliny/ui/TOCInline'
import type { MDXComponents } from 'mdx/types'
import Image from './Image'
import CustomLink from './Link'
import TableWrapper from './TableWrapper'
import Pre from './Pre'

const IframeEmbed = dynamic(() => import('./IframeEmbed'))
const NewsletterForm = dynamic(() => import('./NewsletterForm'))

function ResponsiveTOCInline(props: TOCInlineProps) {
  return (
    <div className="mdx-inline-toc">
      <TOCInline {...props} />
    </div>
  )
}

export const components: MDXComponents = {
  Image,
  TOCInline: ResponsiveTOCInline,
  IframeEmbed,
  a: CustomLink,
  pre: Pre,
  table: TableWrapper,
  BlogNewsletterForm: NewsletterForm,
}
