import { ReactNode } from 'react'
import type { Authors } from 'contentlayer/generated'
import Socials from '@/components/Socials'
import Image from '@/components/Image'

interface Props {
  children: ReactNode
  content: Omit<Authors, '_id' | '_raw' | 'body'>
}

export default function AuthorLayout({ children, content }: Props) {
  const { name, avatar, occupation, company, email, twitter, bluesky, linkedin, github } = content

  return (
    <section className="column inner about">
      <div className="id-card">
        {avatar && (
          <Image
            src={avatar}
            alt={name}
            className="avatar"
            width={270}
            height={270}
            sizes="135px"
            quality={85}
            priority
          />
        )}
        <h1>{name}</h1>
        <p>
          {occupation}
          {company && (
            <>
              <br />
              {company}
            </>
          )}
        </p>
        <Socials
          github={github}
          email={email}
          linkedin={linkedin}
          twitter={twitter}
          bluesky={bluesky}
        />
      </div>
      <div className="post-text">{children}</div>
    </section>
  )
}
