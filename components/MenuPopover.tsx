'use client'

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from 'react'

interface MenuPopoverProps {
  className?: string
  buttonLabel: string
  buttonTitle?: string
  dataPopup?: string
  buttonContent: ReactNode
  panelId?: string
  panelAs?: 'div' | 'nav'
  panelLabel?: string
  children: (controls: { close: () => void }) => ReactNode
}

export default function MenuPopover({
  className,
  buttonLabel,
  buttonTitle,
  dataPopup,
  buttonContent,
  panelId,
  panelAs = 'div',
  panelLabel,
  children,
}: MenuPopoverProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const autoId = useId()
  const resolvedPanelId = panelId || autoId

  const close = useCallback(() => {
    setOpen(false)
  }, [])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Node && !rootRef.current?.contains(target)) {
        setOpen(false)
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!open) return
    const next = event.relatedTarget
    if (next instanceof Node && rootRef.current?.contains(next)) return
    setOpen(false)
  }

  return (
    <div ref={rootRef} className={className} onBlur={handleBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={buttonLabel}
        title={buttonTitle}
        data-popup={dataPopup}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={resolvedPanelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        {buttonContent}
      </button>
      {open &&
        (panelAs === 'nav' ? (
          <nav className="popup" id={resolvedPanelId} aria-label={panelLabel}>
            {children({ close })}
          </nav>
        ) : (
          <div className="popup" id={resolvedPanelId} aria-label={panelLabel}>
            {children({ close })}
          </div>
        ))}
    </div>
  )
}
