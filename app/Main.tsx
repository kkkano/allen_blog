'use client'

import { useEffect, useRef } from 'react'
import Orbit from '@/components/Orbit'
import Link from '@/components/Link'
import Image from '@/components/Image'
import TypeWriter from '@/components/TypeWriter'
import NewsletterForm from '@/components/NewsletterForm'
import Socials from '@/components/Socials'
import PostList, { type Entry } from '@/components/PostList'
import Icon, { Flare, Scrawl } from '@/components/Icon'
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
  const portrait = useRef<HTMLDivElement>(null)
  const { enabled } = useMotion()
  useEffect(() => {
    if (!enabled) return
    const hero = intro.current
    const target = portrait.current
    if (!hero || !target) return

    let inView = true
    let observer: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true
        },
        { threshold: 0 }
      )
      observer.observe(hero)
    }

    let frameId = 0
    let pendingX = 0
    let pendingY = 0
    const flush = () => {
      frameId = 0
      if (!inView) return
      const width = window.innerWidth || 1
      const height = window.innerHeight || 1
      target.style.setProperty('--mx', (pendingX / width - 0.5).toFixed(3))
      target.style.setProperty('--my', (pendingY / height - 0.5).toFixed(3))
    }

    const move = (event: PointerEvent) => {
      if (!inView || event.pointerType === 'touch') return
      pendingX = event.clientX
      pendingY = event.clientY
      if (!frameId) frameId = requestAnimationFrame(flush)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      if (frameId) cancelAnimationFrame(frameId)
      observer?.disconnect()
    }
  }, [enabled])
  return (
    <div className="front">
      <section className="intro" ref={intro}>
        <div className="portrait" ref={portrait}>
          <Orbit />
          <Link href="/about" className="face" aria-label="关于 Allen">
            <Image
              className="avatar"
              width={232}
              height={232}
              sizes="116px"
              priority
              quality={85}
              src={avatar}
              alt={siteMetadata.author}
            />
          </Link>
        </div>
        <h1>
          Hi, I’m{' '}
          <span className="hero-name">
            Allen
            <Scrawl />
          </span>
          <em className="hero-dot">.</em>
          <Flare />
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
