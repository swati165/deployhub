import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/** Centred card used by the password reset pages. */
function AuthCard({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center relative overflow-hidden px-4 py-10">
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-primary/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-brand-secondary/20 rounded-full blur-[120px]" />
      <Link to="/login" className="absolute top-5 left-5 z-20 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-brand-primary transition-colors">
        <ArrowLeft size={16} /> Back to sign in
      </Link>
      <div className="glass rounded-2xl p-8 w-full max-w-md relative z-10">
        <div className="flex flex-col items-center mb-6 text-center">
          <img src="/logo.png" alt="" className="w-16 h-16 rounded-2xl shadow-lg shadow-pink-900/25 mb-3" />
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="text-text-secondary text-sm mt-1">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  )
}

export default AuthCard
