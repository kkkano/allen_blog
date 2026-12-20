import HomeView from '@/lib/views/HomeView'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
    languages: {
      'zh-CN': '/',
      en: '/en',
    },
  },
}

export default function Page() {
  return <HomeView locale="zh" />
}
