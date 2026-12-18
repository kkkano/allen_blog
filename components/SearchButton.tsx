'use client'

import { useContext } from 'react'
import { AlgoliaButton } from 'pliny/search/AlgoliaButton'
import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'
import { OpenSearch } from './Search'

export default function SearchButton({ label = false }: { label?: boolean }) {
  const open = useContext(OpenSearch)
  const provider = siteMetadata.search?.provider
  const content = (
    <>
      <Icon name="search" size={label ? 17 : 20} />
      {label && (
        <>
          搜索文章 <kbd>Ctrl K</kbd>
        </>
      )}
    </>
  )
  if (provider === 'algolia') return <AlgoliaButton aria-label="搜索文章">{content}</AlgoliaButton>
  if (provider !== 'kbar') return null
  return (
    <button
      type="button"
      aria-label="搜索文章"
      title="搜索文章 (Ctrl K)"
      data-search=""
      onClick={open}
    >
      {content}
    </button>
  )
}
