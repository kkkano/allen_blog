'use client'

import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'

export default function ScrollTopAndComment() {
  return (
    <div className="float-tools">
      {siteMetadata.comments?.provider && (
        <button
          type="button"
          aria-label="前往评论"
          onClick={() => document.getElementById('comment')?.scrollIntoView()}
        >
          <Icon name="chat" size={19} />
        </button>
      )}
      <button type="button" aria-label="回到页首" onClick={() => window.scrollTo({ top: 0 })}>
        <Icon name="arrowUp" size={19} />
      </button>
    </div>
  )
}
