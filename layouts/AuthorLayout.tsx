import { ReactNode } from 'react'
import type { Authors } from 'contentlayer/generated'
import Socials from '@/components/Socials'
import Avatar from '@/components/Avatar'

interface Props {
  children: ReactNode
  content: Omit<Authors, '_id' | '_raw' | 'body'>
}

export default function AuthorLayout({ children, content }: Props) {
  const { name, avatar, occupation, company, email, twitter, bluesky, linkedin, github } = content

  return (
    <section className="column inner about">
      <div className="id-card">
        {avatar && <Avatar src={avatar} alt={name} size={135} />}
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
