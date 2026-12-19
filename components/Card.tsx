import Image from './Image'
import Link from './Link'
import Icon from './Icon'
import type projectsData from '@/data/projectsData'

export default function Card({ title, description, imgSrc, href }: (typeof projectsData)[number]) {
  const contents = (
    <>
      {imgSrc && (
        <div className="cover">
          <Image
            src={imgSrc}
            alt={title}
            width={800}
            height={450}
            sizes="(max-width: 760px) calc(100vw - 44px), 392px"
            quality={85}
          />
        </div>
      )}
      <h2>
        {title}
        {href && <Icon name="upRight" size={19} />}
      </h2>
      <p>{description}</p>
    </>
  )
  return href ? (
    <Link className="project" href={href}>
      {contents}
    </Link>
  ) : (
    <article className="project">{contents}</article>
  )
}
