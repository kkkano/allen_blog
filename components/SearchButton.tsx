'use client'

import { useContext } from 'react'
import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'
import { OpenSearch } from './Search'

export default function SearchButton({ label = false }: { label?: boolean }) {
  const { open, prefetch } = useContext(OpenSearch)
  const provider = siteMetadata.search?.provider
  if (provider !== 'kbar') return null

  return (
    <button
      type="button"
      aria-label="搜索文章"
      title="搜索文章 (Ctrl K)"
      data-search=""
      onPointerEnter={prefetch}
      onFocus={prefetch}
      onClick={open}
    >
      <Icon name="search" size={label ? 17 : 20} />
      {label && (
        <>
          搜索文章 <kbd>Ctrl K</kbd>
        </>
      )}
    </button>
  )
}
