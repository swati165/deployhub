import { useState } from 'react'
import AuthCard from '../components/AuthCard'
import Button from '../components/Button'
import { apiRequest } from '../utils/api'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })
      setMessage(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="We will email you a link to set a new one.">
      {error && <div role="alert" className="bg-status-failed/10 border border-status-failed/30 text-status-failed text-sm rounded-lg px-4 py-2.5 mb-4">{error}</div>}
      {message ? (
        <p role="status" className="text-sm text-center text-text-secondary">{message} It works for 30 minutes. Check your spam folder too.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm text-text-secondary space-y-1.5">
            Email address
            <input type="email" required autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="w-full bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 text-sm outline-none focus:border-brand-primary" />
          </label>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            {loading ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}

export default ForgotPassword
