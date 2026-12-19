'use client'

import Icon from './Icon'
import { FormEvent, useEffect, useRef, useState } from 'react'
import { recordNewsletterSubmission } from './ActivityTracker'

type NewsletterResponse = {
  error?: string
  message?: string
  fallbackUrl?: string
}

type Status = 'idle' | 'submitting' | 'success' | 'error'

export default function NewsletterForm({
  title = '订阅新文章',
  apiUrl = '/api/newsletter',
}: {
  title?: string
  apiUrl?: string
}) {
  const sectionRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const configLoadedRef = useRef(false)
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const [fallbackUrl, setFallbackUrl] = useState('')
  const [embedAction, setEmbedAction] = useState('')

  const formAction = apiUrl === '/api/newsletter' ? embedAction : ''

  useEffect(() => {
    if (apiUrl !== '/api/newsletter' || configLoadedRef.current) return
    const section = sectionRef.current
    if (!section) return

    const controller = new AbortController()
    const loadConfig = () => {
      if (configLoadedRef.current) return
      configLoadedRef.current = true
      // Buttondown's verification page needs a browser form submission in embed mode.
      fetch(apiUrl, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : null))
        .then((config) => {
          if (config?.mode === 'embed' && config.formAction) setEmbedAction(config.formAction)
        })
        .catch(() => {
          // POST still provides a direct subscription link if loading the config fails.
          if (!controller.signal.aborted) setEmbedAction('')
        })
    }

    if (typeof IntersectionObserver === 'undefined') {
      loadConfig()
      return () => controller.abort()
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadConfig()
          observer.disconnect()
        }
      },
      { rootMargin: '120px 0px' }
    )
    observer.observe(section)

    return () => {
      observer.disconnect()
      controller.abort()
    }
  }, [apiUrl])

  const isSubmitting = status === 'submitting'
  const isSubmitted = status === 'success'
  const isError = status === 'error'

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (formAction) {
      recordNewsletterSubmission()
      setStatus('idle')
      setFallbackUrl('')
      setMessage('请在新页面完成验证，再查看邮箱中的确认信。')
      return
    }

    event.preventDefault()

    if (!inputRef.current || isSubmitting || isSubmitted) {
      return
    }

    const email = inputRef.current.value.trim()
    setStatus('submitting')
    setMessage('')
    setFallbackUrl('')
    recordNewsletterSubmission()

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      })

      const data = (await response.json()) as NewsletterResponse

      if (!response.ok || data.error || !data.message) {
        setStatus('error')
        setMessage(data.error || '暂时无法订阅，请稍后重试。')
        setFallbackUrl(data.fallbackUrl || '')
        return
      }

      inputRef.current.value = ''
      setStatus('success')
      setMessage(data.message)
    } catch {
      setStatus('error')
      setMessage('网络连接失败，请稍后重试。')
    }
  }

  return (
    <section className="letter" ref={sectionRef}>
      <h2>
        <Icon name="mail" size={24} /> {title}
      </h2>
      <form
        action={formAction || undefined}
        method="post"
        target={formAction ? '_blank' : undefined}
        rel="noopener noreferrer"
        onSubmit={onSubmit}
        aria-busy={isSubmitting}
      >
        {formAction && <input type="hidden" name="embed" value="1" />}
        <input
          ref={inputRef}
          type="email"
          aria-label="邮箱地址"
          name="email"
          required
          autoComplete="email"
          placeholder={isSubmitted ? '已提交' : '你的邮箱地址'}
          disabled={isSubmitting || isSubmitted}
        />
        <button type="submit" disabled={isSubmitting || isSubmitted}>
          {isSubmitting ? '提交中…' : isSubmitted ? '已提交' : '订阅'}{' '}
          <Icon name={isSubmitted ? 'check' : 'right'} size={16} />
        </button>
      </form>
      {message && (
        <p role={isError ? 'alert' : 'status'}>
          {message}
          {fallbackUrl && (
            <>
              {' '}
              <a href={fallbackUrl} target="_blank" rel="noopener noreferrer">
                备用订阅入口
              </a>
            </>
          )}
        </p>
      )}
    </section>
  )
}
