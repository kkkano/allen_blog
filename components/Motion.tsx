'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { usePathname } from 'next/navigation'

const MotionContext = createContext({ enabled: true, reduced: false, toggle: () => {} })
export const useMotion = () => useContext(MotionContext)
const preference = 'allen-reduce-motion'

let touchmarkTemplate: HTMLSpanElement | null = null

function createTouchmark(): HTMLSpanElement {
  if (!touchmarkTemplate) {
    const tpl = document.createElement('span')
    tpl.className = 'touchmark'
    tpl.setAttribute('aria-hidden', 'true')
    tpl.innerHTML = `<svg viewBox="0 0 64 48" fill="none"><path pathLength="1" d="M4 32Q29 16 56 17" stroke="var(--berry)" stroke-width="2.5" stroke-linecap="round"/><path fill="var(--mint)" d="M48 1Q49 9 57 10 49 11 48 19 47 11 39 10 47 9 48 1Z"/></svg>`
    touchmarkTemplate = tpl
  }
  return touchmarkTemplate.cloneNode(true) as HTMLSpanElement
}

function flourish(event: PointerEvent) {
  const target = event.target
  if (event.button !== 0 || !(target instanceof Element) || !target.closest('a,button,summary'))
    return
  const mark = createTouchmark()
  mark.style.left = `${event.clientX}px`
  mark.style.top = `${event.clientY}px`
  document.body.append(mark)
  mark
    .animate(
      [
        { opacity: 0, transform: 'scale(.38)' },
        { opacity: 0.93, transform: 'scale(.93)', offset: 0.32 },
        { opacity: 0, transform: 'translateY(-6px) scale(1.13)' },
      ],
      { duration: 395, easing: 'ease-out' }
    )
    .finished.finally(() => mark.remove())
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const prevPathnameRef = useRef(pathname)
  const [quiet, setQuiet] = useState(false)
  const [reduced, setReduced] = useState(false)
  const enabled = !quiet && !reduced
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(media.matches)
    sync()
    try {
      setQuiet(localStorage.getItem(preference) === 'true')
    } catch {
      /* Private browsing */
    }
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.motion = enabled ? 'on' : 'off'
    if (!enabled) return
    document.addEventListener('pointerdown', flourish, { passive: true })
    return () => document.removeEventListener('pointerdown', flourish)
  }, [enabled])

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return
    prevPathnameRef.current = pathname
    if (enabled)
      document.getElementById('content')?.animate(
        [
          { opacity: 0.55, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240, easing: 'ease-out' }
      )
  }, [pathname, enabled])

  const toggle = useCallback(() => {
    setQuiet((prev) => {
      const next = !prev
      try {
        localStorage.setItem(preference, String(next))
      } catch {
        /* Session only */
      }
      return next
    })
  }, [])

  const value = useMemo(() => ({ enabled, reduced, toggle }), [enabled, reduced, toggle])

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}
