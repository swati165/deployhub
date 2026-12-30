import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, UserRound, Eye, EyeOff, Loader2, ArrowLeft } from 'lucide-react'
import Button from '../components/Button'
import { loginUser } from '../utils/auth'
import { apiRequest } from '../utils/api'

function Signup() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (!name.trim() || !email.trim() || !password) {
      setError('Please complete all fields.')
      return
    }
    if (new TextEncoder().encode(password).length < 12) {
      setError('Use a password with at least 12 characters.')
      return
    }

    setLoading(true)
    try {
      const result = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      loginUser(result.token)
      // Save the name on the profile so Settings shows it. The account already
      // exists at this point, so a failure here should not block sign-up.
      try {
        await apiRequest('/settings/profile', {
          method: 'PATCH',
          body: JSON.stringify({ fullName: name.trim().slice(0, 80) }),
        })
      } catch {
        // The name can still be set later from Settings
      }
      navigate('/app', { replace: true })
    } catch (signupError) {
      setError(signupError.message || 'Unable to create your account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center relative overflow-hidden px-4 py-10">
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-primary/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-brand-secondary/20 rounded-full blur-[120px]" />

      {/* Way back to the public home page */}
      <Link to="/" className="absolute top-5 left-5 z-20 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-brand-primary transition-colors">
        <ArrowLeft size={16} /> Back to home
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="glass rounded-2xl p-8 w-full max-w-md relative z-10"
      >
        <div className="flex flex-col items-center mb-8">
          <Link to="/" aria-label="DeployHub home" className="mb-3">
            <img src="/logo.png" alt="" className="w-16 h-16 rounded-2xl shadow-lg shadow-pink-900/25" />
          </Link>
          <h1 className="text-xl font-bold">Create your account</h1>
          <p className="text-text-secondary text-sm mt-1">Get started with your DeployHub workspace</p>
        </div>

        <p className="rounded-lg border border-brand-primary/25 bg-brand-primary/10 px-4 py-2.5 mb-4 text-xs leading-5 text-text-secondary">
          Sign-up is invite only for this demo. Only approved email addresses can create an account.
        </p>

        {error && (
          <div role="alert" className="bg-status-failed/10 border border-status-failed/30 text-status-failed text-sm rounded-lg px-4 py-2.5 mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signup-name" className="text-sm text-text-secondary mb-1.5 block">Full name</label>
            <div className="flex items-center gap-2 bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 focus-within:border-brand-primary transition-colors">
              <UserRound size={16} className="text-text-tertiary" />
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                className="bg-transparent outline-none text-sm w-full placeholder:text-text-tertiary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email" className="text-sm text-text-secondary mb-1.5 block">Email address</label>
            <div className="flex items-center gap-2 bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 focus-within:border-brand-primary transition-colors">
              <Mail size={16} className="text-text-tertiary" />
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                className="bg-transparent outline-none text-sm w-full placeholder:text-text-tertiary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className="text-sm text-text-secondary mb-1.5 block">Password</label>
            <div className="flex items-center gap-2 bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 focus-within:border-brand-primary transition-colors">
              <Lock size={16} className="text-text-tertiary" />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 12 characters"
                className="bg-transparent outline-none text-sm w-full placeholder:text-text-tertiary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="text-text-tertiary hover:text-text-primary transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <p className="text-xs leading-5 text-text-tertiary">
            Use 12 to 72 characters. Your password is stored as a secure hash.
          </p>

          <Button type="submit" variant="primary" size="lg" className="w-full mt-2" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Creating account...
              </>
            ) : 'Create account'}
          </Button>
        </form>

        <p className="text-center text-sm text-text-tertiary mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-primary hover:underline">Sign in</Link>
        </p>
      </motion.div>
    </div>
  )
}

export default Signup
