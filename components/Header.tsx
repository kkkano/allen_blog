'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import headerNavLinks from '@/data/headerNavLinks'
import Autograph from '@/components/Autograph'
import Underline from '@/components/Underline'
import Link from './Link'
import MobileNav from './MobileNav'
import ThemeSwitch from './ThemeSwitch'
import SearchButton from './SearchButton'
import { useMotion } from './Motion'

export default function Header() {
  const pathname = usePathname()
  const nav = useRef<HTMLElement>(null)
  const trail = useRef<HTMLSpanElement>(null)
  const [signing, setSigning] = useState(true)
  const { enabled } = useMotion()
  const active = '/' + pathname.split('/')[1]

  function track(item?: HTMLAnchorElement) {
    const link = item || nav.current?.querySelector<HTMLAnchorElement>('[aria-current]')
    if (!trail.current || !link) return
    trail.current.style.width = `${link.offsetWidth}px`
    trail.current.style.transform = `translateX(${link.offsetLeft}px)`
  }
  useEffect(() => {
    let scrolled = window.scrollY > 24
    document.documentElement.classList.toggle('scrolled', scrolled)
    const update = () => {
      const next = window.scrollY > 24
      if (next !== scrolled) {
        scrolled = next
        document.documentElement.classList.toggle('scrolled', next)
      }
    }
    window.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(() => track())
    if (nav.current) observer.observe(nav.current)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
    }
  }, [])
  useEffect(() => track(), [pathname])
  return (
    <header id="mast">
      <div className="bar">
        <Link
          href="/"
          aria-label="Allen’s Blog 首页"
          className={signing && enabled ? 'brand signing' : 'brand'}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') setSigning(true)
          }}
          onAnimationEnd={(event) => {
            if (
              event.animationName === 'sign-off' &&
              event.target instanceof Element &&
              event.target.matches('path:last-child')
            )
              setSigning(false)
          }}
        >
          <Autograph />
        </Link>
        <nav
          className="desktop"
          aria-label="主导航"
          ref={nav}
          onPointerLeave={() => track()}
          onBlur={() => track()}
        >
          {headerNavLinks.map(({ href, title }) => (
            <Link
              href={href}
              key={href}
              aria-current={active === href ? 'page' : undefined}
              onPointerEnter={(event) => track(event.currentTarget)}
              onFocus={(event) => track(event.currentTarget)}
            >
              {title}
            </Link>
          ))}
          <span ref={trail} className="trail" aria-hidden="true">
            <Underline />
          </span>
        </nav>
        <div className="settings">
          <div className="tools">
            <SearchButton />
            <ThemeSwitch />
            <MobileNav active={active} />
          </div>
        </div>
      </div>
    </header>
  )
}
