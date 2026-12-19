import Script from 'next/script'

interface UmamiAnalyticsProps {
  umamiWebsiteId?: string
  src?: string
}

export default function UmamiAnalytics({
  umamiWebsiteId,
  src = 'https://analytics.umami.is/script.js',
}: UmamiAnalyticsProps) {
  if (process.env.NODE_ENV !== 'production' || !umamiWebsiteId) {
    return null
  }

  return <Script async defer strategy="lazyOnload" data-website-id={umamiWebsiteId} src={src} />
}
