'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useLocale } from './LocaleProvider'
import type { Locale, Messages } from '@/lib/i18n'
import {
  fallbackAttachmentTitle,
  normalizeMomentImages,
  resolveAttachmentUrl,
  type AttachmentType,
  type Moment,
  type MomentImage,
} from '@/lib/moments'

export type { Moment, MomentImage }

type LightboxState = {
  images: MomentImage[]
  index: number
} | null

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
  const [lightbox, setLightbox] = useState<LightboxState>(null)

  useEffect(() => {
    if (hasInitial) return
    const controller = new AbortController()
    fetch('/api/moments', { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || t.momentsError)
        setMoments(
          Array.isArray(payload.moments)
            ? payload.moments.map((item: Moment) => ({
                ...item,
                images: normalizeMomentImages(item.images),
              }))
            : []
        )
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

  useEffect(() => {
    if (!lightbox) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setLightbox(null)
      } else if (event.key === 'ArrowRight') {
        setLightbox((prev) =>
          prev && prev.images.length > 1
            ? { ...prev, index: (prev.index + 1) % prev.images.length }
            : prev
        )
      } else if (event.key === 'ArrowLeft') {
        setLightbox((prev) =>
          prev && prev.images.length > 1
            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
            : prev
        )
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightbox])

  return (
    <>
      <div className="moments-feed" aria-live="polite">
        {loading && <p className="moments-state">{t.momentsLoading}</p>}
        {!loading && error && <p className="moments-state error">{error}</p>}
        {!loading && !error && moments.length === 0 && (
          <p className="moments-state">{t.momentsEmpty}</p>
        )}
        {!loading &&
          !error &&
          moments.map((moment) => {
            const images = normalizeMomentImages(moment.images)
            const bodyText = getMomentText(moment.body, moment.body_en, displayLocale)
            const hasAttachment =
              Boolean(moment.attachment_type) &&
              Boolean(
                getMomentText(moment.attachment_title, moment.attachment_title_en, displayLocale) ||
                moment.attachment_url
              )
            return (
              <article className="moment-card" key={moment.id}>
                <div className="moment-date">
                  <span aria-hidden="true" className="moment-marker" />
                  <time dateTime={moment.created_at}>
                    {formatDate(moment.created_at, displayLocale)}
                  </time>
                </div>
                <div className="moment-content">
                  {bodyText && <p className="moment-body">{bodyText}</p>}
                  {images.length > 0 && (
                    <MomentImageGrid
                      images={images}
                      openAria={t.momentImageOpenAria}
                      onOpen={(index) => setLightbox({ images, index })}
                    />
                  )}
                  {hasAttachment && (
                    <MomentAttachment
                      moment={moment}
                      labels={t.momentsAttachments}
                      locale={displayLocale}
                    />
                  )}
                </div>
              </article>
            )
          })}
      </div>

      {lightbox && (
        <div
          className="moment-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={t.momentLightboxCloseAria}
        >
          <button
            type="button"
            className="moment-lightbox-backdrop"
            aria-label={t.momentLightboxCloseAria}
            onClick={() => setLightbox(null)}
          />
          <button
            type="button"
            className="moment-lightbox-close"
            aria-label={t.momentLightboxCloseAria}
            onClick={() => setLightbox(null)}
          >
            ×
          </button>
          {lightbox.images.length > 1 && (
            <button
              type="button"
              className="moment-lightbox-nav prev"
              aria-label={t.momentLightboxPrevAria}
              onClick={() =>
                setLightbox((prev) =>
                  prev
                    ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
                    : null
                )
              }
            >
              ‹
            </button>
          )}
          <div className="moment-lightbox-stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.images[lightbox.index].url}
              alt={lightbox.images[lightbox.index].alt || ''}
              className="moment-lightbox-img"
              referrerPolicy="no-referrer"
            />
            {(lightbox.images[lightbox.index].alt || lightbox.images.length > 1) && (
              <div className="moment-lightbox-caption">
                {lightbox.images[lightbox.index].alt && (
                  <span>{lightbox.images[lightbox.index].alt}</span>
                )}
                {lightbox.images.length > 1 && (
                  <span className="moment-lightbox-counter">
                    {lightbox.index + 1} / {lightbox.images.length}
                  </span>
                )}
              </div>
            )}
          </div>
          {lightbox.images.length > 1 && (
            <button
              type="button"
              className="moment-lightbox-nav next"
              aria-label={t.momentLightboxNextAria}
              onClick={() =>
                setLightbox((prev) =>
                  prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
                )
              }
            >
              ›
            </button>
          )}
        </div>
      )}
    </>
  )
}

function MomentImageGrid({
  images,
  openAria,
  onOpen,
}: {
  images: MomentImage[]
  openAria: (index: number, total: number) => string
  onOpen: (index: number) => void
}) {
  const layoutClass =
    images.length === 1
      ? 'is-single'
      : images.length === 2
        ? 'is-two'
        : images.length === 4
          ? 'is-four'
          : 'is-grid'

  return (
    <div className={`moment-images ${layoutClass}`}>
      {images.map((image, index) => (
        <button
          key={`${image.url}-${index}`}
          type="button"
          className="moment-image-tile"
          aria-label={openAria(index + 1, images.length)}
          onClick={() => onOpen(index)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt={image.alt || ''}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
          />
        </button>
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
  const [imgFailed, setImgFailed] = useState(false)
  const type = moment.attachment_type
  const resolvedUrl = resolveAttachmentUrl(
    moment.attachment_url,
    moment.attachment_title,
    moment.attachment_title_en
  )
  const rawTitle = getMomentText(moment.attachment_title, moment.attachment_title_en, locale)
  const title = rawTitle || (resolvedUrl ? fallbackAttachmentTitle(resolvedUrl) : '')
  const subtitle = getMomentText(moment.attachment_subtitle, moment.attachment_subtitle_en, locale)

  useEffect(() => {
    setImgFailed(false)
  }, [moment.attachment_image_url])

  if (!type || !title) return null

  const showCoverImage = Boolean(moment.attachment_image_url) && !imgFailed
  const coverSrc = moment.attachment_image_url
    ? `/api/moments/cover/${moment.id}?v=${encodeURIComponent(moment.attachment_image_url)}`
    : ''

  const card = (
    <>
      {showCoverImage ? (
        <Image
          unoptimized
          width={82}
          height={98}
          className="moment-attachment-image"
          src={coverSrc}
          alt=""
          loading="lazy"
          onError={() => setImgFailed(true)}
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
      {resolvedUrl && (
        <svg viewBox="0 0 20 20" aria-hidden="true" className="moment-external-icon">
          <path d="M11 3h6v6M17 3 9 11" />
          <path d="M15 11v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
        </svg>
      )}
    </>
  )

  return resolvedUrl ? (
    <a
      className={`moment-attachment ${type}`}
      href={resolvedUrl}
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
