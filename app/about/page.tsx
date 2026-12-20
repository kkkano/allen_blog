import { genPageMetadata } from 'app/seo'
import AboutView from '@/lib/views/AboutView'

export const metadata = genPageMetadata({
  title: 'About',
  alternates: {
    canonical: '/about',
    languages: { 'zh-CN': '/about', en: '/en/about' },
  },
})

export default function Page() {
  return <AboutView locale="zh" />
}
