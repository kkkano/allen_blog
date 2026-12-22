'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import {
  ADMIN_IGNORE_STORAGE_KEY,
  isAutomatedBrowserClient,
  isValidVisitorId,
  VISITOR_STORAGE_KEY,
} from '@/lib/analyticsFilter'

function shouldSkipTracking() {
  if (isAutomatedBrowserClient()) return true
  try {
    return window.localStorage.getItem(ADMIN_IGNORE_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function getVisitorId() {
  const stored = window.localStorage.getItem(VISITOR_STORAGE_KEY)
  if (isValidVisitorId(stored)) return stored

  const created = window.crypto.randomUUID()
  window.localStorage.setItem(VISITOR_STORAGE_KEY, created)
  return created
}

function recordEvent(
  visitorId: string,
  eventType: 'page_view' | 'page_time' | 'click' | 'newsletter_submit',
  path: string,
  details: { target?: string; durationMs?: number } = {}
) {
  const payload = JSON.stringify({
    visitorId,
    eventType,
    path,
    target: details.target,
    durationMs: details.durationMs,
  })

  if (navigator.sendBeacon) {
    const sent = navigator.sendBeacon(
      '/api/events',
      new Blob([payload], { type: 'application/json' })
    )
    if (sent) return
  }

  void fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => undefined)
}

export function recordNewsletterSubmission() {
  try {
    if (shouldSkipTracking()) return
    recordEvent(getVisitorId(), 'newsletter_submit', window.location.pathname, {
      target: '订阅提交',
    })
  } catch {
    // Subscription must continue when browser storage is unavailable.
  }
}

export default function ActivityTracker() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || pathname === '/studio' || pathname.startsWith('/api/')) return
    if (shouldSkipTracking()) return

    let visitorId: string
    try {
      visitorId = getVisitorId()
    } catch {
      return
    }

    let idleHandle: number | null = null
    let timeoutHandle: number | null = null
    const sendPageView = () => {
      idleHandle = null
      timeoutHandle = null
      recordEvent(visitorId, 'page_view', pathname)
    }

    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(sendPageView, { timeout: 2000 })
    } else {
      timeoutHandle = window.setTimeout(sendPageView, 120)
    }

    let visibleSince = document.visibilityState === 'visible' ? Date.now() : null
    let visibleDuration = 0

    function finishVisiblePeriod() {
      if (visibleSince === null) return
      visibleDuration += Date.now() - visibleSince
      visibleSince = null
    }

    function sendDuration() {
      finishVisiblePeriod()
      if (visibleDuration < 1000) return
      recordEvent(visitorId, 'page_time', pathname, {
        durationMs: Math.round(visibleDuration),
      })
      visibleDuration = 0
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        sendDuration()
        return
      }
      if (visibleSince === null) visibleSince = Date.now()
    }

    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return
      const control = event.target.closest<HTMLElement>('a, button, [role="button"]')
      if (!control || control.closest('[data-track-ignore]')) return

      const anchor = control instanceof HTMLAnchorElement ? control : null
      if (anchor && !['http:', 'https:'].includes(anchor.protocol)) return
      const label =
        control.dataset.track ||
        control.getAttribute('aria-label') ||
        control.getAttribute('title') ||
        control.textContent?.trim().slice(0, 100) ||
        '按钮'
      const target = anchor ? anchor.href : `button: ${label}`
      const dispatch = () => recordEvent(visitorId, 'click', pathname, { target })
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(dispatch, { timeout: 1500 })
      } else {
        window.setTimeout(dispatch, 0)
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    document.addEventListener('click', onClick, { passive: true })
    window.addEventListener('pagehide', sendDuration)

    return () => {
      if (idleHandle !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleHandle)
      }
      if (timeoutHandle !== null) {
        window.clearTimeout(timeoutHandle)
      }
      sendDuration()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      document.removeEventListener('click', onClick)
      window.removeEventListener('pagehide', sendDuration)
    }
  }, [pathname])

  return null
}
