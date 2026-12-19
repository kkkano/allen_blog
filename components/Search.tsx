'use client'

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type FuseType from 'fuse.js'
import siteMetadata from '@/data/siteMetadata'
import type { Blog } from 'contentlayer/generated'
import { formatDate } from 'lib/formatDate'
import Icon from './Icon'
import Link from './Link'

type Document = Pick<Blog, 'path' | 'title' | 'date' | 'summary' | 'tags'>
type SearchContextValue = {
  open: () => void
  prefetch: () => void
}

export const OpenSearch = createContext<SearchContextValue>({
  open: () => {},
  prefetch: () => {},
})

function ArticleSearch({ children, source }: { children: ReactNode; source: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const loadingRef = useRef(false)
  const loadedRef = useRef(false)
  const fuseCtorRef = useRef<typeof FuseType | null>(null)

  const [posts, setPosts] = useState<Document[]>()
  const [fuseReady, setFuseReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const loadIndex = useCallback(async () => {
    if (loadedRef.current || loadingRef.current) return
    loadingRef.current = true
    setFailed(false)
    try {
      const [response, fuseModule] = await Promise.all([
        fetch(source),
        fuseCtorRef.current ? Promise.resolve({ default: fuseCtorRef.current }) : import('fuse.js'),
      ])
      if (!response.ok) throw new Error('Search index unavailable')
      const data = (await response.json()) as Document[]
      fuseCtorRef.current = fuseModule.default
      loadedRef.current = true
      setPosts(data)
      setFuseReady(true)
    } catch {
      setFailed(true)
    } finally {
      loadingRef.current = false
    }
  }, [source])

  const open = useCallback(() => {
    setQuery('')
    setActive(0)
    dialog.current?.showModal()
    input.current?.focus()
    if (results.current) results.current.scrollTop = 0
    void loadIndex()
  }, [loadIndex])

  useEffect(() => {
    const shortcut = (event: globalThis.KeyboardEvent) => {
      if (event.isComposing || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k')
        return
      event.preventDefault()
      if (dialog.current?.open) dialog.current.close()
      else open()
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [open])

  // Rendering and keyboard selection must use the same synchronous result set.
  const index = useMemo(() => {
    if (!fuseReady || !fuseCtorRef.current || !posts) return null
    const Fuse = fuseCtorRef.current
    return new Fuse(posts, {
      keys: [
        'title',
        'summary',
        'tags',
        'date',
        { name: 'published', getFn: (post) => formatDate(post.date) },
      ],
      ignoreLocation: true,
      threshold: 0.2,
    })
  }, [posts, fuseReady])

  const hits = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) return posts || []
    if (!index) return []
    return index.search(trimmed).map((hit) => hit.item)
  }, [query, index, posts])

  const contextValue = useMemo(() => ({ open, prefetch: loadIndex }), [open, loadIndex])

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') {
      event.preventDefault()
      dialog.current?.close()
      return
    }
    if (!hits.length) return
    if (event.key === 'Enter') {
      event.preventDefault()
      results.current?.querySelector<HTMLAnchorElement>('[aria-selected=true]')?.click()
      return
    }
    const up = event.key === 'ArrowUp' || (event.ctrlKey && event.key === 'p')
    const down = event.key === 'ArrowDown' || (event.ctrlKey && event.key === 'n')
    if (!up && !down) return
    event.preventDefault()
    const next = (active + (up ? -1 : 1) + hits.length) % hits.length
    setActive(next)
    document
      .getElementById(`result-${next}`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }

  return (
    <OpenSearch.Provider value={contextValue}>
      {children}
      <dialog
        ref={dialog}
        id="search"
        aria-label="搜索文章"
        onPointerDown={(event) => {
          if (event.currentTarget === event.target) dialog.current?.close()
        }}
      >
        <div className="query">
          <Icon name="search" size={22} />
          <input
            ref={input}
            type="search"
            role="combobox"
            aria-label="搜索标题、摘要或标签"
            placeholder="搜索标题、摘要或标签"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={true}
            aria-controls="search-results"
            aria-activedescendant={hits.length ? `result-${active}` : undefined}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
              if (results.current) results.current.scrollTop = 0
            }}
            onKeyDown={onKeyDown}
          />
          <button type="button" aria-label="关闭搜索" onClick={() => dialog.current?.close()}>
            <Icon name="cross" />
          </button>
        </div>
        <div className="results" ref={results}>
          <p role="status">
            {failed
              ? '文章索引加载失败'
              : !posts
                ? '正在加载…'
                : query.trim()
                  ? `找到 ${hits.length} 篇文章`
                  : '最近文章'}
          </p>
          {failed && (
            <button type="button" onClick={() => void loadIndex()}>
              重试
            </button>
          )}
          <div role="listbox" id="search-results" aria-label="搜索结果">
            {hits.map((post, i) => (
              <Link
                key={post.path}
                href={`/${post.path}`}
                id={`result-${i}`}
                role="option"
                aria-selected={active === i}
                className={active === i ? 'chosen' : ''}
                onPointerMove={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => dialog.current?.close()}
              >
                <Icon name="article" size={17} />
                <span>{post.title}</span>
                <time dateTime={post.date}>{post.date.slice(0, 10)}</time>
              </Link>
            ))}
          </div>
        </div>
      </dialog>
    </OpenSearch.Provider>
  )
}

export default function Search({ children }: { children: ReactNode }) {
  const config = siteMetadata.search
  if (config?.provider === 'kbar' && config.kbarConfig?.searchDocumentsPath) {
    return <ArticleSearch source={config.kbarConfig.searchDocumentsPath}>{children}</ArticleSearch>
  }
  return <>{children}</>
}
