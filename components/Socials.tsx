import siteMetadata from '@/data/siteMetadata'
import Icon from './Icon'
import Link from './Link'
import SocialIcon from './social-icons'

export default function Socials({
  github = siteMetadata.github,
  email = siteMetadata.email,
  linkedin = siteMetadata.linkedin,
  twitter,
  bluesky,
}: {
  github?: string | null
  email?: string | null
  linkedin?: string | null
  twitter?: string | null
  bluesky?: string | null
}) {
  const links = [
    ['github', 'GitHub', github],
    ['mail', '邮件', email && `mailto:${email}`],
    ['linkedin', 'LinkedIn', linkedin],
  ] as const
  return (
    <div className="socials">
      {links.map(
        ([icon, label, href]) =>
          href && (
            <Link key={icon} href={href} title={label} aria-label={label}>
              <Icon name={icon} size={21} />
            </Link>
          )
      )}
      {twitter && <SocialIcon kind="x" href={twitter} />}
      {bluesky && <SocialIcon kind="bluesky" href={bluesky} />}
    </div>
  )
}
