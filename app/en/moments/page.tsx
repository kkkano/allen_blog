import { genPageMetadata } from 'app/seo'
import MomentsView from '@/lib/views/MomentsView'

export const revalidate = 60

export const metadata = genPageMetadata({
  title: 'Moments',
  description: 'Allen’s moments and quick notes.',
  robots: { index: false, follow: false },
})

export default async function MomentsPage() {
  return <MomentsView locale="en" />
}
