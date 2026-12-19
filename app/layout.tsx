import 'css/tailwind.css'

import 'css/afterglow.css'
import UmamiAnalytics from '@/components/UmamiAnalytics'
import Header from '@/components/Header'
import { MotionProvider } from '@/components/Motion'
import Search from '@/components/Search'
import Footer from '@/components/Footer'
import ActivityTracker from '@/components/ActivityTracker'
import siteMetadata from '@/data/siteMetadata'
import { ThemeProviders } from './theme-providers'
import { LocaleProvider } from '@/components/LocaleProvider'
import { getLocale } from '@/lib/locale.server'
import { getMessages } from '@/lib/i18n'
import { Metadata } from 'next'

export const metadata: Metadata = {
  metadataBase: new URL(siteMetadata.siteUrl),
  title: {
    default: `${siteMetadata.title} · Allen Wang 的 AI 与编程技术博客`,
    template: `%s | ${siteMetadata.title}`,
  },
  description: siteMetadata.seoDescription,
  openGraph: {
    title: siteMetadata.title,
    description: siteMetadata.seoDescription,
    url: './',
    siteName: siteMetadata.title,
    images: [siteMetadata.socialBanner],
    locale: 'zh_CN',
    type: 'website',
  },
  alternates: {
    canonical: './',
    types: {
      'application/rss+xml': `${siteMetadata.siteUrl}/feed.xml`,
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  // Search console ownership tags are configured as Vercel env vars, so no code change is needed to add them
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: Object.fromEntries(
      [
        ['baidu-site-verification', process.env.NEXT_PUBLIC_BAIDU_SITE_VERIFICATION],
        ['msvalidate.01', process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION],
        ['bytedance-verification-code', process.env.NEXT_PUBLIC_BYTEDANCE_SITE_VERIFICATION],
      ].filter(([, value]) => value)
    ),
  },
  twitter: {
    title: siteMetadata.title,
    card: 'summary_large_image',
    images: [siteMetadata.socialBanner],
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const basePath = process.env.BASE_PATH || ''
  const iconPath = `${basePath}/static/favicons`
  const locale = await getLocale()
  const t = getMessages(locale)

  return (
    <html lang={locale === 'en' ? 'en' : 'zh-CN'} suppressHydrationWarning>
      <link
        rel="apple-touch-icon"
        sizes="180x180"
        href={`${iconPath}/apple-touch-icon.png?v=cce12c4e`}
      />
      <link
        rel="icon"
        type="image/png"
        sizes="32x32"
        href={`${iconPath}/favicon-32x32.png?v=cce12c4e`}
      />
      <link
        rel="icon"
        type="image/png"
        sizes="16x16"
        href={`${iconPath}/favicon-16x16.png?v=cce12c4e`}
      />
      <link
        rel="icon"
        href={`${iconPath}/favicon.svg?v=cce12c4e`}
        sizes="any"
        type="image/svg+xml"
      />
      <link rel="manifest" href={`${iconPath}/site.webmanifest?v=cce12c4e`} />
      <link rel="mask-icon" href={`${iconPath}/safari-pinned-tab.svg?v=cce12c4e`} color="#10aaa6" />
      <meta name="msapplication-TileImage" content={`${iconPath}/mstile-150x150.png?v=cce12c4e`} />
      <meta name="msapplication-TileColor" content="#fffcfa" />
      <meta name="theme-color" media="(prefers-color-scheme: light)" content="#fffcfa" />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#201c28" />
      <link rel="alternate" type="application/rss+xml" href={`${basePath}/feed.xml`} />
      <body>
        <div className="ambient-gradient" aria-hidden="true" />
        <ThemeProviders>
          <LocaleProvider initialLocale={locale}>
            <ActivityTracker />
            <UmamiAnalytics
              umamiWebsiteId={siteMetadata.analytics?.umamiAnalytics?.umamiWebsiteId}
            />
            <MotionProvider>
              <Search>
                <a className="skip" href="#content">
                  {t.skipToContent}
                </a>
                <Header />
                <main id="content" tabIndex={-1}>
                  {children}
                </main>
                <Footer />
              </Search>
            </MotionProvider>
          </LocaleProvider>
        </ThemeProviders>
      </body>
    </html>
  )
}
