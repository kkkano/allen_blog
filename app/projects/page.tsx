import projectsData from '@/data/projectsData'
import Card from '@/components/Card'
import { genPageMetadata } from 'app/seo'

export const metadata = genPageMetadata({ title: 'Projects' })

export default function Projects() {
  return (
    <section className="column inner">
      <div className="page-head">
        <h1>项目</h1>
      </div>
      <div className="projects">
        {projectsData.map((project) => (
          <Card key={project.title} {...project} />
        ))}
      </div>
    </section>
  )
}
