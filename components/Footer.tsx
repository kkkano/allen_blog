import Link from './Link'
import siteMetadata from '@/data/siteMetadata'
import Socials from './Socials'

export default function Footer() {
  return (
    <footer id="foot">
      <div className="column">
        <Link href="/">
          © {new Date().getFullYear()} {siteMetadata.author}
        </Link>
        <Socials />
        <a className="footer-credit" href="/feed.xml">
          RSS Feed
        </a>
      </div>
    </footer>
  )
}
