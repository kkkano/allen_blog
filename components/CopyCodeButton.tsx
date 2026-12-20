'use client'

import { useCallback, useRef, useState } from 'react'
import Icon from './Icon'
import { useLocale } from './LocaleProvider'

export default function CopyCodeButton() {
  const { locale } = useLocale()
  const [copied, setCopied] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const handleCopy = useCallback(async () => {
    const code = buttonRef.current?.closest('.codebox')?.querySelector('pre')?.textContent || ''
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard permission errors in restricted contexts.
    }
  }, [])

  const label = locale === 'en' ? (copied ? 'Copied' : 'Copy') : copied ? '已复制' : '复制'
  const ariaLabel = locale === 'en' ? 'Copy code' : '复制代码'

  return (
    <button ref={buttonRef} type="button" onClick={handleCopy} aria-label={ariaLabel}>
      <Icon name={copied ? 'check' : 'copy'} size={15} />
      {label}
    </button>
  )
}
