'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { LinkProps } from 'next/link'
import type { AnchorHTMLAttributes } from 'react'

type PrefetchLinkProps = LinkProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string
  }

/**
 * Keeps Next.js static viewport prefetching enabled and also kicks off a prefetch
 * on touchstart so mobile taps get an extra 80–150ms head start before navigation.
 */
export default function PrefetchLink({ href, onTouchStart, ...rest }: PrefetchLinkProps) {
  const router = useRouter()

  return (
    <Link
      href={href}
      onTouchStart={(event) => {
        router.prefetch(href)
        onTouchStart?.(event)
      }}
      {...rest}
    />
  )
}
