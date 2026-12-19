import Orbit from '@/components/Orbit'
import HeroPortrait from '@/components/HeroPortrait'
import Link from '@/components/Link'
import Image from '@/components/Image'
import TypeWriter from '@/components/TypeWriter'
import NewsletterForm from '@/components/NewsletterForm'
import Socials from '@/components/Socials'
import PostList, { type Entry } from '@/components/PostList'
import Icon, { Flare, Scrawl } from '@/components/Icon'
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
  return (
    <div className="front">
      <section className="intro">
        <HeroPortrait>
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
        </HeroPortrait>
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
