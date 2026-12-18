'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react'
import { useTheme } from 'next-themes'
import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'
import { useMotion } from './Motion'

const modes = [
  { value: 'light', label: '浅色', icon: 'sun' },
  { value: 'dark', label: '深色', icon: 'moon' },
  { value: 'gradient', label: '渐变', icon: 'gradient' },
  { value: 'system', label: '跟随系统', icon: 'system' },
] as const

export default function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  const { enabled, reduced, toggle } = useMotion()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const current =
    modes.find((mode) => mode.value === (mounted ? theme : siteMetadata.theme)) || modes[2]
  function change(mode: string, event: MouseEvent<HTMLButtonElement>) {
    if (current.value === mode) return
    if (!enabled || !document.startViewTransition) return setTheme(mode)
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = event.detail ? event.clientX : bounds.left + bounds.width / 2
    const y = event.detail ? event.clientY : bounds.top + bounds.height / 2
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))
    const transition = document.startViewTransition(() => {
      setTheme(mode)
      return new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
    })
    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 475,
            easing: 'cubic-bezier(.22,.68,.3,1)',
            pseudoElement: '::view-transition-new(root)',
          }
        )
      })
      .catch(() => {})
  }
  return (
    <Popover>
      <PopoverButton aria-label="切换主题" title={`外观 · ${current.label}`} data-popup="themes">
        <Icon name={current.icon} />
      </PopoverButton>
      <PopoverPanel className="popup" id="themes">
        {({ close }) => (
          <>
            {modes.map((mode) => (
              <button
                type="button"
                key={mode.value}
                aria-pressed={current.value === mode.value}
                data-mode={mode.value}
                onClick={(event) => {
                  change(mode.value, event)
                  close()
                }}
              >
                <Icon name={mode.icon} size={17} />
                {mode.label}
                <Icon name="check" size={15} />
              </button>
            ))}
            <button
              type="button"
              data-motion-toggle=""
              aria-pressed={enabled}
              disabled={reduced}
              onClick={toggle}
            >
              <span>{reduced ? '跟随系统减弱动效' : '交互动效'}</span>
              <i />
            </button>
          </>
        )}
      </PopoverPanel>
    </Popover>
  )
}
