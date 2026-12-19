'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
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

const themeClasses = ['light', 'dark', 'gradient'] as const

function resolveThemeClass(mode: string): (typeof themeClasses)[number] {
  if (mode === 'dark' || mode === 'gradient' || mode === 'light') return mode
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyThemeClassSync(mode: string) {
  const resolved = resolveThemeClass(mode)
  const root = document.documentElement
  root.classList.remove(...themeClasses)
  root.classList.add(resolved)
  root.style.colorScheme = resolved === 'dark' ? 'dark' : 'light'
}

export default function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  const { enabled, reduced, toggle } = useMotion()
  const [mounted, setMounted] = useState(false)
  const activeTransitionRef = useRef<ViewTransition | null>(null)
  useEffect(() => setMounted(true), [])
  const current =
    modes.find((mode) => mode.value === (mounted ? theme : siteMetadata.theme)) || modes[2]

  function change(mode: string, _event: MouseEvent<HTMLButtonElement>, close: () => void) {
    if (current.value === mode) {
      close()
      return
    }

    flushSync(() => {
      close()
    })

    if (!enabled || typeof document.startViewTransition !== 'function') {
      document.documentElement.classList.add('theme-switching')
      applyThemeClassSync(mode)
      setTheme(mode)
      requestAnimationFrame(() => document.documentElement.classList.remove('theme-switching'))
      return
    }

    activeTransitionRef.current?.skipTransition()

    const root = document.documentElement
    root.classList.add('theme-switching')

    const transition = document.startViewTransition(() => {
      applyThemeClassSync(mode)
      flushSync(() => {
        setTheme(mode)
      })
    })
    activeTransitionRef.current = transition

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              'polygon(0% 100%, 0% 100%, 0% 100%)',
              'polygon(0% 100%, 215% 100%, 0% -115%)',
            ],
          },
          {
            duration: 480,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        )
      })
      .catch(() => {})

    transition.finished
      .catch(() => {})
      .finally(() => {
        root.classList.remove('theme-switching')
        if (activeTransitionRef.current === transition) {
          activeTransitionRef.current = null
        }
      })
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
                onClick={(event) => change(mode.value, event, close)}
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
