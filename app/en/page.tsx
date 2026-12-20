import HomeView from '@/lib/views/HomeView'
import type { Metadata } from 'next'
import siteMetadata from '@/data/siteMetadata'

export const metadata: Metadata = {
  title: {
    absolute: `${siteMetadata.title} · AI & Engineering Technical Blog by Allen Wang`,
  },
  description: siteMetadata.description,
  alternates: {
    canonical: '/en',
    languages: {
      'zh-CN': '/',
      en: '/en',
    },
  },
  openGraph: {
    locale: 'en_US',
  },
}

export default function Page() {
  return <HomeView locale="en" />
}
