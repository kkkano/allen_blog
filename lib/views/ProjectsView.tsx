import projectsData from '@/data/projectsData'
import Card from '@/components/Card'
import { getMessages, type Locale } from '@/lib/i18n'

export default function ProjectsView({ locale }: { locale: Locale }) {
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
