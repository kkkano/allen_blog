'use client'

import { useEffect, useRef } from 'react'
import Orbit from '@/components/Orbit'
import Link from '@/components/Link'
import Image from '@/components/Image'
import TypeWriter from '@/components/TypeWriter'
import NewsletterForm from '@/components/NewsletterForm'
import Socials from '@/components/Socials'
import PostList, { type Entry } from '@/components/PostList'
import Icon from '@/components/Icon'
import { useMotion } from '@/components/Motion'
import siteMetadata from '@/data/siteMetadata'

const MAX_DISPLAY = 5
const fallbackWords = [
  'Machine Learning',
  'Deep Learning',
  'Neural Networks',
  'Data Science',
  'AI Engineering',
]

export default function Home({
  posts,
  topTags,
  avatar,
}: {
  posts: Entry[]
  topTags: string[]
  avatar: string
}) {
  const intro = useRef<HTMLElement>(null)
  const { enabled } = useMotion()
  useEffect(() => {
    if (!enabled) return
    const move = (event: PointerEvent) => {
      const hero = intro.current
      if (!hero || event.pointerType === 'touch' || hero.getBoundingClientRect().bottom < 0) return
      hero.style.setProperty('--mx', (event.clientX / innerWidth - 0.5).toFixed(3))
      hero.style.setProperty('--my', (event.clientY / innerHeight - 0.5).toFixed(3))
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [enabled])
  return (
    <div className="front">
      <section className="intro" ref={intro}>
        <div className="portrait">
          <Orbit />
          <Link href="/about" className="face" aria-label="关于 Allen">
            <Image
              className="avatar"
              width={240}
              height={240}
              priority
              quality={95}
              src={avatar}
              alt={siteMetadata.author}
            />
          </Link>
        </div>
        <h1>
          Hi, I’m Allen<span>.</span>
        </h1>
        <div className="explore">
          Exploring <TypeWriter words={topTags.length ? topTags : fallbackWords} />
        </div>
        <p className="bio">写代码，也写下没想明白的事。</p>
        <Socials />
      </section>
      <section className="recent column">
        <div className="section-head">
          <h2>
            <Icon name="pen" />
            最近文章
          </h2>
          <Link className="all" href="/blog">
            全部文章 <Icon name="right" size={17} />
          </Link>
        </div>
        <PostList posts={posts.slice(0, MAX_DISPLAY)} />
        {siteMetadata.newsletter?.provider && <NewsletterForm />}
      </section>
    </div>
  )
}
