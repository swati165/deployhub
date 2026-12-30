import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import Button from '../components/Button'
import { apiRequest } from '../utils/api'

function ResetPassword() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) })
      setDone(true)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Set a new password" subtitle="Use 12 to 72 characters.">
      {error && <div role="alert" className="bg-status-failed/10 border border-status-failed/30 text-status-failed text-sm rounded-lg px-4 py-2.5 mb-4">{error}</div>}
      {done ? (
        <p role="status" className="text-sm text-center text-text-secondary">
          Your password is changed. <Link to="/login" className="text-brand-primary hover:underline">Sign in</Link>
        </p>
      ) : !token ? (
        <p className="text-sm text-center text-text-secondary">
          This link is incomplete. <Link to="/forgot-password" className="text-brand-primary hover:underline">Ask for a new one</Link>
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm text-text-secondary space-y-1.5">
            New password
            <input type="password" required minLength={12} maxLength={72} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 text-sm outline-none focus:border-brand-primary" />
          </label>
          <label className="block text-sm text-text-secondary space-y-1.5">
            Type it again
            <input type="password" required minLength={12} maxLength={72} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className="w-full bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 text-sm outline-none focus:border-brand-primary" />
          </label>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            {loading ? 'Saving...' : 'Change password'}
          </Button>
        </form>
      )}
    </AuthCard>
  )
}

export default ResetPassword
