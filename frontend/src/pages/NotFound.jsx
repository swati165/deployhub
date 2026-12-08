import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/**
 * NotFound (404)
 * Shown for any URL that no route matches, instead of a blank page.
 */
function NotFound() {
  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <img src="/logo.png" alt="" className="mx-auto mb-5 w-16 h-16 rounded-2xl shadow-lg shadow-indigo-900/25" />
        <p className="text-sm font-semibold text-brand-primary">404</p>
        <h1 className="mt-2 text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-text-secondary">
          The page you are looking for doesn&apos;t exist or has moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-700"
        >
          <ArrowLeft size={16} /> Back to home
        </Link>
      </div>
    </div>
  )
}

export default NotFound
