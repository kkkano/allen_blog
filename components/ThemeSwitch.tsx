'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { useTheme } from 'next-themes'
import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'
import MenuPopover from './MenuPopover'
import { useMotion } from './Motion'
import { useLocale } from './LocaleProvider'

const modes = [
  { value: 'light', icon: 'sun' },
  { value: 'dark', icon: 'moon' },
  { value: 'gradient', icon: 'gradient' },
  { value: 'system', icon: 'system' },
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
  const { t } = useLocale()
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
    <MenuPopover
      buttonLabel={t.themeLabel}
      buttonTitle={`${t.themePrefix} · ${t.themeModes[current.value]}`}
      dataPopup="themes"
      buttonContent={<Icon name={current.icon} />}
      panelId="themes"
    >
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
              {t.themeModes[mode.value]}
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
            <span>{reduced ? t.motionReduced : t.motionEnabled}</span>
            <i />
          </button>
        </>
      )}
    </MenuPopover>
  )
}
