'use client'

import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'
import { useLocale } from './LocaleProvider'

export default function ScrollTopAndComment() {
  const { t } = useLocale()
  return (
    <div className="float-tools">
      {siteMetadata.comments?.provider && (
        <button
          type="button"
          aria-label={t.toCommentsAria}
          onClick={() => document.getElementById('comment')?.scrollIntoView()}
        >
          <Icon name="chat" size={19} />
        </button>
      )}
      <button
        type="button"
        aria-label={t.backToTopAria}
        onClick={() => window.scrollTo({ top: 0 })}
      >
        <Icon name="arrowUp" size={19} />
      </button>
    </div>
  )
}
