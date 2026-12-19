'use client'

import { useEffect, useRef } from 'react'

export default function ReadingProgress() {
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let docHeight = 0
    let frameId = 0

    const measure = () => {
      docHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    }

    const paint = () => {
      frameId = 0
      const bar = barRef.current
      if (!bar) return
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0
      bar.style.transform = `scaleX(${ratio})`
    }

    const schedule = () => {
      if (!frameId) frameId = requestAnimationFrame(paint)
    }

    measure()
    paint()

    const onResize = () => {
      measure()
      schedule()
    }

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    observer?.observe(document.documentElement)

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      if (frameId) cancelAnimationFrame(frameId)
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <div id="progress" ref={barRef} aria-hidden="true" />
}
