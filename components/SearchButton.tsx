'use client'

import { useContext } from 'react'
import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'
import { OpenSearch } from './Search'
import { useLocale } from './LocaleProvider'

export default function SearchButton({ label = false }: { label?: boolean }) {
  const { open, prefetch } = useContext(OpenSearch)
  const { t } = useLocale()
  const provider = siteMetadata.search?.provider
  if (provider !== 'kbar') return null

  return (
    <button
      type="button"
      aria-label={t.searchAria}
      title={t.searchTitle}
      data-search=""
      onPointerEnter={prefetch}
      onFocus={prefetch}
      onClick={open}
    >
      <Icon name="search" size={label ? 17 : 20} />
      {label && (
        <>
          {t.searchLabel} <kbd>Ctrl K</kbd>
        </>
      )}
    </button>
  )
}
