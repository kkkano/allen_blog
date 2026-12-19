'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Icon from './Icon'
import { useLocale } from './LocaleProvider'

type HeadingItem = {
  id: string
  tag: string
  label: string
  el: HTMLElement
}

export default function TOCSidebar() {
  const pathname = usePathname()
  const { locale, t } = useLocale()
  const [headings, setHeadings] = useState<HeadingItem[]>([])
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const offsetsRef = useRef<number[]>([])
  const details = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    // Read the rendered heading IDs so MDX math, repeated titles and non-Latin slugs match exactly.
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('#post-body :is(h1,h2,h3)[id]')
    )
    setHeadings(
      sections.map((section) => ({
        id: section.id,
        tag: section.localName,
        label: (section.textContent || '').trim(),
        el: section,
      }))
    )
    const desktop = matchMedia('(min-width:1081px)')
    const resize = () => {
      if (details.current) details.current.open = desktop.matches
    }

    let scrollFrameId = 0
    let measureFrameId = 0

    const compute = () => {
      scrollFrameId = 0
      const offsets = offsetsRef.current
      const len = offsets.length
      if (!len) return
      const threshold = window.scrollY + 148
      let lo = 0
      let hi = len - 1
      let index = 0
      while (lo <= hi) {
        const mid = (lo + hi) >> 1
        if (offsets[mid] <= threshold) {
          index = mid
          lo = mid + 1
        } else {
          hi = mid - 1
        }
      }
      if (index !== activeRef.current) {
        activeRef.current = index
        setActive(index)
      }
    }

    const measureOffsets = () => {
      measureFrameId = 0
      const scrollY = window.scrollY
      offsetsRef.current = sections.map((section) => section.getBoundingClientRect().top + scrollY)
      compute()
    }

    const scheduleMeasure = () => {
      if (!measureFrameId) measureFrameId = requestAnimationFrame(measureOffsets)
    }

    const update = () => {
      if (!scrollFrameId) scrollFrameId = requestAnimationFrame(compute)
    }

    resize()
    measureOffsets()

    const postBody = document.getElementById('post-body')
    let bodyObserver: ResizeObserver | null = null
    if (postBody && typeof ResizeObserver !== 'undefined') {
      bodyObserver = new ResizeObserver(scheduleMeasure)
      bodyObserver.observe(postBody)
    }

    desktop.addEventListener('change', resize)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', scheduleMeasure, { passive: true })
    return () => {
      if (scrollFrameId) cancelAnimationFrame(scrollFrameId)
      if (measureFrameId) cancelAnimationFrame(measureFrameId)
      bodyObserver?.disconnect()
      desktop.removeEventListener('change', resize)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [pathname, locale])
  useEffect(() => {
    const nav = details.current?.querySelector('nav')
    const item = nav?.children[active] as HTMLElement | undefined
    if (
      nav &&
      item &&
      (item.offsetTop < nav.scrollTop ||
        item.offsetTop + item.offsetHeight > nav.scrollTop + nav.clientHeight)
    )
      nav.scrollTop = item.offsetTop - 70
  }, [active, headings])
  return (
    <aside className="toc" hidden={!headings.length}>
      <details ref={details}>
        <summary>
          <Icon name="list" size={18} />
          {t.tocTitle}
          <Icon name="down" size={16} />
        </summary>
        <nav aria-label={t.tocAria}>
          {headings.map((section, index) => (
            <button
              type="button"
              className={`depth-${section.tag}`}
              key={section.id}
              aria-current={active === index ? 'location' : undefined}
              onClick={() => {
                if (details.current && innerWidth <= 1080) details.current.open = false
                section.el.scrollIntoView({ block: 'start' })
              }}
            >
              {section.label}
            </button>
          ))}
        </nav>
      </details>
    </aside>
  )
}
