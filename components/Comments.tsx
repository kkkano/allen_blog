'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import { useLocale } from './LocaleProvider'

const Giscus = dynamic(() => import('@giscus/react'), { ssr: false })

function normalizeDiscussionTerm(raw?: string | null): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/^en(?=\/|$)/, '')
    .replace(/^\/+/, '')
    .replace(/\.(?:html?|mdx?)$/i, '')
  return cleaned || 'index'
}

interface CommentsProps {
  term?: string
}

const Comments = ({ term }: CommentsProps) => {
  const { theme, resolvedTheme } = useTheme()
  const { locale } = useLocale()
  const pathname = usePathname()
  const containerRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const commentsTheme = theme === 'dark' || resolvedTheme === 'dark' ? 'dark' : 'light'
  const discussionTerm = normalizeDiscussionTerm(term || pathname)

  useEffect(() => {
    const el = containerRef.current
    if (!el || visible) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '320px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible])

  return (
    <div className="wrapper" id="Comment" ref={containerRef}>
      {visible && (
        <Giscus
          repo="kkkano/allen_blog"
          repoId="R_kgDONxOD7A"
          category="General"
          categoryId="DIC_kwDONxOD7M4CmjqM"
          mapping="specific"
          term={discussionTerm}
          strict="0"
          reactionsEnabled="1"
          emitMetadata="0"
          inputPosition="bottom"
          theme={commentsTheme}
          lang={locale === 'en' ? 'en' : 'zh-CN'}
          loading="lazy"
        />
      )}
    </div>
  )
}

export default Comments
