'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useRef } from 'react'
import type { LinkProps } from 'next/link'
import type { AnchorHTMLAttributes } from 'react'

type PrefetchLinkProps = LinkProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string
  }

/**
 * Prefetches only on hover or keyboard focus so a page with many links does not
 * flood a mobile connection or compete with the navigation a tap starts.
 */
export default function PrefetchLink({
  href,
  onTouchStart,
  onPointerEnter,
  onFocus,
  ...rest
}: PrefetchLinkProps) {
  const router = useRouter()
  const prefetchedRef = useRef(false)

  const prefetch = useCallback(() => {
    if (prefetchedRef.current) return
    prefetchedRef.current = true
    void router.prefetch(href)
  }, [href, router])

  return (
    <Link
      href={href}
      prefetch={false}
      onPointerEnter={(event) => {
        prefetch()
        onPointerEnter?.(event)
      }}
      onFocus={(event) => {
        prefetch()
        onFocus?.(event)
      }}
      onTouchStart={onTouchStart}
      {...rest}
    />
  )
}
