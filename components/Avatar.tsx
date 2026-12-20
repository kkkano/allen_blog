import type { ImgHTMLAttributes } from 'react'

const basePath = process.env.BASE_PATH || ''

interface AvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string
  size: number
  alt: string
}

/**
 * Serves a single pre-sized static WebP avatar URL across all pages (Home, Post, About)
 * so the browser reuses the memory cache with zero /_next/image cold-encoding latency.
 */
export default function Avatar({
  src = '/static/images/allen_avatar.webp',
  size,
  alt,
  className = 'avatar',
  ...rest
}: AvatarProps) {
  const resolvedSrc = src.startsWith('http') ? src : `${basePath}${src}`
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      width={size}
      height={size}
      className={className}
      loading="eager"
      decoding="sync"
      fetchPriority="high"
      {...rest}
    />
  )
}
