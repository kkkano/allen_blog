'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Icon from './Icon'

export default function TOCSidebar() {
  const pathname = usePathname()
  const [headings, setHeadings] = useState<HTMLElement[]>([])
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const details = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    // Read the rendered heading IDs so MDX math, repeated titles and non-Latin slugs match exactly.
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('#post-body :is(h1,h2,h3)[id]')
    )
    setHeadings(sections)
    const desktop = matchMedia('(min-width:1081px)')
    const resize = () => {
      if (details.current) details.current.open = desktop.matches
    }
    let frameId = 0
    const compute = () => {
      frameId = 0
      let index = 0
      for (let i = 1; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top > 148) break
        index = i
      }
      if (index !== activeRef.current) {
        activeRef.current = index
        setActive(index)
      }
    }
    const update = () => {
      if (!frameId) frameId = requestAnimationFrame(compute)
    }
    resize()
    compute()
    desktop.addEventListener('change', resize)
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      if (frameId) cancelAnimationFrame(frameId)
      desktop.removeEventListener('change', resize)
      window.removeEventListener('scroll', update)
    }
  }, [pathname])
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
          目录
          <Icon name="down" size={16} />
        </summary>
        <nav aria-label="文章目录">
          {headings.map((section, index) => (
            <button
              type="button"
              className={`depth-${section.localName}`}
              key={section.id}
              aria-current={active === index ? 'location' : undefined}
              onClick={() => {
                if (details.current && innerWidth <= 1080) details.current.open = false
                section.scrollIntoView({ block: 'start' })
              }}
            >
              {section.innerText.trim()}
            </button>
          ))}
        </nav>
      </details>
    </aside>
  )
}
