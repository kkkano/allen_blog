'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useLocale } from './LocaleProvider'
import type { Locale, Messages } from '@/lib/i18n'

type AttachmentType = 'film' | 'music' | 'book' | 'link'

export type Moment = {
  id: string
  body: string
  body_en: string | null
  attachment_type: 'film' | 'music' | 'book' | 'link' | null
  attachment_title: string | null
  attachment_title_en: string | null
  attachment_subtitle: string | null
  attachment_subtitle_en: string | null
  attachment_url: string | null
  attachment_image_url: string | null
  visibility: 'public' | 'private'
  created_at: string
}

function formatDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(value))
}

export default function MomentsFeed({
  initialMoments = null,
  locale: initialLocale,
}: {
  initialMoments?: Moment[] | null
  locale?: Locale
}) {
  const { locale, t } = useLocale()
  const displayLocale = initialLocale ?? locale
  const hasInitial = Array.isArray(initialMoments)
  const [moments, setMoments] = useState<Moment[]>(hasInitial ? initialMoments : [])
  const [loading, setLoading] = useState(!hasInitial)
  const [error, setError] = useState('')

  useEffect(() => {
    if (hasInitial) return
    const controller = new AbortController()
    fetch('/api/moments', { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || t.momentsError)
        setMoments(payload.moments)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError(t.momentsError)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [hasInitial, t.momentsError])

  return (
    <div className="moments-feed" aria-live="polite">
      {loading && <p className="moments-state">{t.momentsLoading}</p>}
      {!loading && error && <p className="moments-state error">{error}</p>}
      {!loading && !error && moments.length === 0 && (
        <p className="moments-state">{t.momentsEmpty}</p>
      )}
      {!loading &&
        !error &&
        moments.map((moment) => (
          <article className="moment-card" key={moment.id}>
            <div className="moment-date">
              <span aria-hidden="true" className="moment-marker" />
              <time dateTime={moment.created_at}>
                {formatDate(moment.created_at, displayLocale)}
              </time>
            </div>
            <div className="moment-content">
              {getMomentText(moment.body, moment.body_en, displayLocale) && (
                <p className="moment-body">
                  {getMomentText(moment.body, moment.body_en, displayLocale)}
                </p>
              )}
              {getMomentText(moment.attachment_title, moment.attachment_title_en, displayLocale) &&
                moment.attachment_type && (
                  <MomentAttachment
                    moment={moment}
                    labels={t.momentsAttachments}
                    locale={displayLocale}
                  />
                )}
            </div>
          </article>
        ))}
    </div>
  )
}

function MomentAttachment({
  moment,
  labels,
  locale,
}: {
  moment: Moment
  labels: Messages['momentsAttachments']
  locale: Locale
}) {
  const type = moment.attachment_type
  const title = getMomentText(moment.attachment_title, moment.attachment_title_en, locale)
  const subtitle = getMomentText(moment.attachment_subtitle, moment.attachment_subtitle_en, locale)
  if (!type || !title) return null

  const card = (
    <>
      {moment.attachment_image_url ? (
        <Image
          unoptimized
          width={82}
          height={98}
          className="moment-attachment-image"
          src={moment.attachment_image_url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className={`moment-attachment-mark ${type}`} aria-hidden="true">
          <MomentMark type={type} />
        </span>
      )}
      <span className="moment-attachment-copy">
        <span className="moment-attachment-label">{labels[type]}</span>
        <strong>{title}</strong>
        {subtitle && <span>{subtitle}</span>}
      </span>
      {moment.attachment_url && (
        <svg viewBox="0 0 20 20" aria-hidden="true" className="moment-external-icon">
          <path d="M11 3h6v6M17 3 9 11" />
          <path d="M15 11v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
        </svg>
      )}
    </>
  )

  return moment.attachment_url ? (
    <a
      className={`moment-attachment ${type}`}
      href={moment.attachment_url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {card}
    </a>
  ) : (
    <div className={`moment-attachment ${type}`}>{card}</div>
  )
}

function getMomentText(
  localizedText: string | null | undefined,
  englishText: string | null | undefined,
  locale: Locale
) {
  const zh = localizedText?.trim() || ''
  const en = englishText?.trim() || ''
  return locale === 'en' ? en || zh : zh || en
}

function MomentMark({ type }: { type: AttachmentType }) {
  if (type === 'film') {
    return (
      <svg viewBox="0 0 32 32">
        <path d="M5 9.5h22v17H5z" />
        <path d="m5 9.5 4-5 7 5 4-5 7 5" />
        <path d="M12 15v6l6-3z" />
      </svg>
    )
  }
  if (type === 'music') {
    return (
      <svg viewBox="0 0 32 32">
        <path d="M19 6v17.2a4.2 4.2 0 1 1-2.5-3.8V10l10-2v12.2a4.2 4.2 0 1 1-2.5-3.8V6.5z" />
      </svg>
    )
  }
  if (type === 'book') {
    return (
      <svg viewBox="0 0 32 32">
        <path d="M16 9.3c-3.2-2.7-7.3-3.2-11-2.2v17c3.8-1 7.8-.5 11 2.2 3.2-2.7 7.2-3.2 11-2.2v-17c-3.7-1-7.8-.5-11 2.2z" />
        <path d="M16 9.5v16.7" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 32 32">
      <path d="M12 20 20 12" />
      <path d="M10.2 22.4 8 24.6a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7.1 0" transform="translate(3 0)" />
      <path d="m21.8 9.6 2.2-2.2a5 5 0 0 1 7 7l-6 6a5 5 0 0 1-7.1 0" transform="translate(-3 0)" />
    </svg>
  )
}
