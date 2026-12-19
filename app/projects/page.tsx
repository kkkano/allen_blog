import projectsData from '@/data/projectsData'
import Card from '@/components/Card'
import { genPageMetadata } from 'app/seo'
import { getLocale } from '@/lib/locale.server'
import { getMessages } from '@/lib/i18n'

export const metadata = genPageMetadata({ title: 'Projects' })

export default async function Projects() {
  const locale = await getLocale()
  const t = getMessages(locale)

  return (
    <section className="column inner">
      <div className="page-head">
        <h1>{t.projectsTitle}</h1>
      </div>
      <div className="projects">
        {projectsData.map((project) => (
          <Card
            key={project.title}
            {...project}
            description={locale === 'en' ? project.descriptionEn : project.description}
          />
        ))}
      </div>
    </section>
  )
}
