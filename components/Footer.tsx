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
        <Link
          className="footer-credit"
          href="https://github.com/timlrx/tailwind-nextjs-starter-blog"
        >
          Tailwind Nextjs Theme
        </Link>
      </div>
    </footer>
  )
}
