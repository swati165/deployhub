import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, Eye, EyeOff, Loader2, GitBranch, ArrowLeft } from 'lucide-react'
import Button from '../components/Button'
import { loginUser } from '../utils/auth'
import { apiRequest } from '../utils/api'

/**
 * Login Page
 * Full-screen sign-in page - does NOT use DashboardLayout (no sidebar/navbar).
 * New accounts are created on the separate /signup page.
 */
function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      loginUser(result.token)
      navigate('/app', { replace: true }) // go to the Dashboard after signing in
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center relative overflow-hidden px-4">
      {/* Decorative background glow blobs - gives depth without being distracting */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-primary/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-brand-secondary/20 rounded-full blur-[120px]" />

      {/* Way back to the public home page */}
      <Link to="/" className="absolute top-5 left-5 z-20 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-brand-primary transition-colors">
        <ArrowLeft size={16} /> Back to home
      </Link>

      {/* Auth Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="glass rounded-2xl p-8 w-full max-w-md relative z-10"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <Link to="/" aria-label="DeployHub home" className="mb-3">
            <img src="/logo.png" alt="" className="w-16 h-16 rounded-2xl shadow-lg shadow-pink-900/25" />
          </Link>
          <h1 className="text-xl font-bold">Welcome to DeployHub</h1>
          <p className="text-text-secondary text-sm mt-1">Sign in to manage your deployments</p>
        </div>

        {error && (
          <div role="alert" className="bg-status-failed/10 border border-status-failed/30 text-status-failed text-sm rounded-lg px-4 py-2.5 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="text-sm text-text-secondary mb-1.5 block">
              Email address
            </label>
            <div className="flex items-center gap-2 bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 focus-within:border-brand-primary transition-colors">
              <Mail size={16} className="text-text-tertiary" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                required
                className="bg-transparent outline-none text-sm w-full placeholder:text-text-tertiary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="text-sm text-text-secondary mb-1.5 block">
              Password
            </label>
            <div className="flex items-center gap-2 bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 focus-within:border-brand-primary transition-colors">
              <Lock size={16} className="text-text-tertiary" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                autoComplete="current-password"
                required
                className="bg-transparent outline-none text-sm w-full placeholder:text-text-tertiary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-text-tertiary hover:text-text-primary transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <p className="text-right text-xs">
            <Link to="/forgot-password" className="text-brand-primary hover:underline">Forgot password?</Link>
          </p>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-2"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </Button>
        </form>

        <p className="text-center text-xs text-text-tertiary mt-6">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="text-brand-primary hover:underline">Create one</Link>
        </p>
        <p className="text-center text-[11px] text-text-tertiary mt-3 flex items-center justify-center gap-1">
          <GitBranch size={12} /> Deployments currently support public GitHub repositories
        </p>
      </motion.div>
    </div>
  )
}

export default Login
