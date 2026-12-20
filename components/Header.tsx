'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { localizePath, navItems, stripLocalePrefix } from '@/lib/i18n'
import Autograph from '@/components/Autograph'
import Underline from '@/components/Underline'
import Link from './Link'
import PrefetchLink from './PrefetchLink'
import MobileNav from './MobileNav'
import ThemeSwitch from './ThemeSwitch'
import LocaleSwitch from './LocaleSwitch'
import SearchButton from './SearchButton'
import { useMotion } from './Motion'
import { useLocale } from './LocaleProvider'

export default function Header() {
  const pathname = usePathname()
  const { locale, t } = useLocale()
  const nav = useRef<HTMLElement>(null)
  const trail = useRef<HTMLSpanElement>(null)
  const metricsRef = useRef<WeakMap<HTMLAnchorElement, { left: number; width: number }>>(
    new WeakMap()
  )
  const [signing, setSigning] = useState(true)
  const { enabled } = useMotion()
  const basePathname = stripLocalePrefix(pathname)
  const active = '/' + basePathname.split('/')[1]

  function measureLinks() {
    const container = nav.current
    if (!container) return
    const next = new WeakMap<HTMLAnchorElement, { left: number; width: number }>()
    container.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
      next.set(link, { left: link.offsetLeft, width: link.offsetWidth })
    })
    metricsRef.current = next
  }

  function track(item?: HTMLAnchorElement) {
    const link = item || nav.current?.querySelector<HTMLAnchorElement>('[aria-current]')
    if (!trail.current || !link) return
    let box = metricsRef.current.get(link)
    if (!box) {
      box = { left: link.offsetLeft, width: link.offsetWidth }
      metricsRef.current.set(link, box)
    }
    trail.current.style.width = `${box.width}px`
    trail.current.style.transform = `translateX(${box.left}px)`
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
    const syncLayout = () => {
      measureLinks()
      track()
    }
    window.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(syncLayout)
    if (nav.current) observer.observe(nav.current)
    void document.fonts?.ready.then(syncLayout)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
    }
  }, [])
  useEffect(() => {
    measureLinks()
    track()
  }, [pathname, locale])
  return (
    <header id="mast">
      <div className="bar">
        <PrefetchLink
          href={localizePath('/', locale)}
          aria-label={t.homeAria}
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
        </PrefetchLink>
        <nav
          className="desktop"
          aria-label={t.mainNavAria}
          ref={nav}
          onPointerLeave={() => track()}
          onBlur={() => track()}
        >
          {navItems.map((item) => (
            <PrefetchLink
              href={localizePath(item.href, locale)}
              key={item.href}
              aria-current={active === item.href ? 'page' : undefined}
              onPointerEnter={(event) => track(event.currentTarget)}
              onFocus={(event) => track(event.currentTarget)}
            >
              {item[locale]}
            </PrefetchLink>
          ))}
          <span ref={trail} className="trail" aria-hidden="true">
            <Underline />
          </span>
        </nav>
        <div className="settings">
          <div className="tools">
            <SearchButton />
            <LocaleSwitch />
            <ThemeSwitch />
            <MobileNav active={active} />
          </div>
        </div>
      </div>
    </header>
  )
}
