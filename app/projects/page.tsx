import { genPageMetadata } from 'app/seo'
import ProjectsView from '@/lib/views/ProjectsView'

export const metadata = genPageMetadata({
  title: 'Projects',
  alternates: {
    canonical: '/projects',
    languages: { 'zh-CN': '/projects', en: '/en/projects' },
  },
})

export default function Projects() {
  return <ProjectsView locale="zh" />
}
