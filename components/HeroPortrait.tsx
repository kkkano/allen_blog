'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { useMotion } from '@/components/Motion'

export default function HeroPortrait({ children }: { children: ReactNode }) {
  const portrait = useRef<HTMLDivElement>(null)
  const { enabled } = useMotion()

  useEffect(() => {
    if (!enabled) return
    const target = portrait.current
    if (!target) return

    let inView = true
    let observer: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true
        },
        { threshold: 0 }
      )
      observer.observe(target)
    }

    let frameId = 0
    let pendingX = 0
    let pendingY = 0
    const flush = () => {
      frameId = 0
      if (!inView) return
      const width = window.innerWidth || 1
      const height = window.innerHeight || 1
      target.style.setProperty('--mx', (pendingX / width - 0.5).toFixed(3))
      target.style.setProperty('--my', (pendingY / height - 0.5).toFixed(3))
    }

    const move = (event: PointerEvent) => {
      if (!inView || event.pointerType === 'touch') return
      pendingX = event.clientX
      pendingY = event.clientY
      if (!frameId) frameId = requestAnimationFrame(flush)
    }

    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      if (frameId) cancelAnimationFrame(frameId)
      observer?.disconnect()
    }
  }, [enabled])

  return (
    <div className="portrait" ref={portrait}>
      {children}
    </div>
  )
}
