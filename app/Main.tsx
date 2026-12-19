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
import { getMessages, type Locale } from '@/lib/i18n'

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
  locale = 'zh',
}: {
  posts: Entry[]
  topTags: string[]
  avatar: string
  locale?: Locale
}) {
  const t = getMessages(locale)

  return (
    <div className="front">
      <section className="intro">
        <HeroPortrait>
          <Orbit />
          <Link href="/about" className="face" aria-label={t.aboutAllenAria}>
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
        <p className="bio">{t.bio}</p>
        <Socials />
      </section>
      <section className="recent column">
        <div className="section-head">
          <h2>
            <Icon name="pen" />
            {t.recentPosts}
          </h2>
          <Link className="all" href="/blog">
            {t.allPosts} <Icon name="right" size={17} />
          </Link>
        </div>
        <PostList posts={posts.slice(0, MAX_DISPLAY)} locale={locale} />
        {siteMetadata.newsletter?.provider && <NewsletterForm />}
      </section>
    </div>
  )
}
