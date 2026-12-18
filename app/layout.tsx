import 'css/tailwind.css'
import 'pliny/search/algolia.css'
import 'remark-github-blockquote-alert/alert.css'

import 'css/afterglow.css'
import { Analytics, AnalyticsConfig } from 'pliny/analytics'
import Header from '@/components/Header'
import { MotionProvider } from '@/components/Motion'
import Search from '@/components/Search'
import Footer from '@/components/Footer'
import siteMetadata from '@/data/siteMetadata'
import { ThemeProviders } from './theme-providers'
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const basePath = process.env.BASE_PATH || ''

  return (
    <html lang={siteMetadata.language} suppressHydrationWarning>
      <link
        rel="apple-touch-icon"
        sizes="76x76"
        href={`${basePath}/static/favicons/apple-touch-icon.png`}
      />
      <link
        rel="icon"
        type="image/png"
        sizes="32x32"
        href={`${basePath}/static/favicons/favicon-32x32.png`}
      />
      <link
        rel="icon"
        type="image/png"
        sizes="16x16"
        href={`${basePath}/static/favicons/favicon-16x16.png`}
      />
      <link
        rel="icon"
        href={`${basePath}/static/favicons/favicon.svg`}
        sizes="any"
        type="image/svg+xml"
      />
      <link rel="manifest" href={`${basePath}/static/favicons/site.webmanifest`} />
      <link
        rel="mask-icon"
        href={`${basePath}/static/favicons/safari-pinned-tab.svg`}
        color="#5bbad5"
      />
      <meta name="msapplication-TileColor" content="#000000" />
      <meta name="theme-color" media="(prefers-color-scheme: light)" content="#fffcfa" />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#201c28" />
      <link rel="alternate" type="application/rss+xml" href={`${basePath}/feed.xml`} />
      <body>
        <ThemeProviders>
          <Analytics analyticsConfig={siteMetadata.analytics as AnalyticsConfig} />
          <MotionProvider>
            <Search>
              <a className="skip" href="#content">
                跳到正文
              </a>
              <Header />
              <main id="content" tabIndex={-1}>
                {children}
              </main>
              <Footer />
            </Search>
          </MotionProvider>
        </ThemeProviders>
      </body>
    </html>
  )
}
