import 'css/studio.css'
import StudioDashboard from '@/components/StudioDashboard'
import { genPageMetadata } from 'app/seo'

export const metadata = genPageMetadata({
  title: '私人工作台',
  robots: { index: false, follow: false },
})

export default function StudioPage() {
  return (
    <section className="column inner studio-page">
      <StudioDashboard />
    </section>
  )
}
