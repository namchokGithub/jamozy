import { Link } from 'react-router'
import { Card } from '../components/ui/Card'
import { Mascot } from '../components/ui/Mascot'
import { PageSurface } from '../components/ui/PageSurface'

export default function NotFoundPage() {
  return (
    <PageSurface contentClassName="max-w-lg">
      <Card className="mt-16 text-center">
        <Mascot className="mx-auto w-24" />
        <h1 className="mt-4 text-xl font-bold">Page not found</h1>
        <p className="mt-2 text-muted">
          The page you're looking for doesn't exist.
        </p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
        >
          Back home
        </Link>
      </Card>
    </PageSurface>
  )
}
