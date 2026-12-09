import { useEffect, useState } from 'react'
import { User, Check, Copy, Trash2, Plus, AlertTriangle, Loader2 } from 'lucide-react'
import Card from '../components/Card'
import Button from '../components/Button'
import Tabs from '../components/Tabs'
import ToggleSwitch from '../components/ToggleSwitch'
import { apiRequest } from '../utils/api'

const tabs = [
  { key: 'profile', label: 'Profile' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'apikeys', label: 'API Keys' },
  { key: 'danger', label: 'Danger Zone' },
]

const inputClass =
  'w-full bg-bg-hover border border-border-subtle rounded-lg px-3 py-2.5 text-sm outline-none focus:border-brand-primary transition-colors'

function Message({ kind, children }) {
  if (!children) return null
  const color = kind === 'error' ? 'text-status-failed' : 'text-status-success'
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`text-sm ${color}`}>{children}</p>
}

function Settings() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-text-secondary text-sm mt-1">
          Manage your account, notifications, and API access
        </p>
      </div>

      <Tabs tabs={tabs} defaultTab="profile">
        {(activeTab) => (
          <>
            {activeTab === 'profile' && <ProfileTab />}
            {activeTab === 'notifications' && <NotificationsTab />}
            {activeTab === 'apikeys' && <ApiKeysTab />}
            {activeTab === 'danger' && <DangerZoneTab />}
          </>
        )}
      </Tabs>
    </div>
  )
}

/* ============================================
   PROFILE TAB — real data from /settings/profile
   ============================================ */
function ProfileTab() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/settings/profile')
      .then(({ profile }) => {
        if (!active) return
        setName(profile.fullName || '')
        setEmail(profile.email || '')
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSaved('')
    try {
      const { profile } = await apiRequest('/settings/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: name, email }),
      })
      setName(profile.fullName || '')
      setEmail(profile.email || '')
      setSaved('Profile saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="max-w-xl">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center mb-6">
        <User size={28} className="text-white" />
      </div>

      {loading ? (
        <p className="text-sm text-text-secondary flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading profile…</p>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="text-sm text-text-secondary mb-1.5 block">Full Name</label>
            <input id="profile-name" type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="profile-email" className="text-sm text-text-secondary mb-1.5 block">Email Address</label>
            <input id="profile-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </div>
          <Message kind="error">{error}</Message>
          <Message kind="ok">{saved}</Message>
          <Button variant="primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</Button>
        </form>
      )}
      {!loading && error && !name && !email && <p className="text-xs text-text-tertiary mt-3">Could not load your profile.</p>}
    </Card>
  )
}

/* ============================================
   NOTIFICATIONS TAB — real data from /settings/notifications
   ============================================ */
const notificationOptions = [
  { key: 'deploySuccess', label: 'Deployment Success', description: 'Get notified when a deployment succeeds' },
  { key: 'deployFailed', label: 'Deployment Failure', description: 'Get notified when a deployment fails' },
  { key: 'podCrash', label: 'Pod Crash Alerts', description: 'Alert when a pod enters crash-loop state' },
  { key: 'weeklyReport', label: 'Weekly Summary', description: 'Receive a weekly usage/performance report' },
]

function NotificationsTab() {
  const [prefs, setPrefs] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/settings/notifications')
      .then(({ preferences }) => active && setPrefs(preferences || {}))
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [])

  const toggle = async (key) => {
    const next = !prefs[key]
    setError('')
    setPrefs((current) => ({ ...current, [key]: next })) // show the change immediately
    try {
      const { preferences } = await apiRequest('/settings/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ preferences: { [key]: next } }),
      })
      setPrefs(preferences)
    } catch (err) {
      setPrefs((current) => ({ ...current, [key]: !next })) // put it back if saving failed
      setError(err.message)
    }
  }

  return (
    <Card className="max-w-xl">
      <h3 className="font-semibold mb-1">Notification Preferences</h3>
      <p className="text-text-tertiary text-xs mb-4">Your choices are saved to your account. Email delivery is not switched on yet.</p>
      <Message kind="error">{error}</Message>
      {!prefs && !error && <p className="text-sm text-text-secondary flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading…</p>}
      {prefs && (
        <div className="space-y-1">
          {notificationOptions.map((item) => (
            <div key={item.key} className="flex items-center justify-between py-3 border-b border-border-subtle last:border-0">
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-text-tertiary text-xs mt-0.5">{item.description}</p>
              </div>
              <ToggleSwitch checked={Boolean(prefs[item.key])} onChange={() => toggle(item.key)} />
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

/* ============================================
   API KEYS TAB — real data from /settings/api-keys
   ============================================ */
function formatDate(value) {
  if (!value) return 'never'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'never' : date.toLocaleDateString()
}

function ApiKeysTab() {
  const [keys, setKeys] = useState(null)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [newKey, setNewKey] = useState(null) // the full key is only shown once
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/settings/api-keys')
      .then(({ apiKeys }) => active && setKeys(apiKeys))
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [])

  const create = async (event) => {
    event.preventDefault()
    setCreating(true)
    setError('')
    setNewKey(null)
    try {
      const { apiKey } = await apiRequest('/settings/api-keys', {
        method: 'POST',
        body: JSON.stringify({ name }),
      })
      setNewKey(apiKey.key)
      setCopied(false)
      setName('')
      setKeys((current) => [{ ...apiKey, key: undefined }, ...(current || [])])
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setError('Could not copy automatically. Select the key and copy it by hand.')
    }
  }

  const revoke = async (key) => {
    if (!window.confirm(`Revoke the key "${key.name}"? Anything using it will stop working.`)) return
    setError('')
    try {
      await apiRequest(`/settings/api-keys/${key.id}`, { method: 'DELETE' })
      setKeys((current) => current.filter((item) => item.id !== key.id))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Card>
      <h3 className="font-semibold mb-4">API Keys</h3>

      <form onSubmit={create} className="flex flex-col sm:flex-row gap-2 mb-4">
        <label htmlFor="key-name" className="sr-only">Key name</label>
        <input id="key-name" type="text" required maxLength={60} placeholder="Key name, e.g. CI pipeline" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        <Button variant="primary" size="sm" icon={Plus} type="submit" disabled={creating}>{creating ? 'Creating…' : 'Generate New Key'}</Button>
      </form>

      <Message kind="error">{error}</Message>

      {newKey && (
        <div className="mb-4 rounded-lg border border-brand-primary/40 bg-bg-hover p-4">
          <p className="text-sm font-medium mb-1">Copy your new key now</p>
          <p className="text-xs text-text-tertiary mb-2">For your security it is shown only once and cannot be viewed again.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all text-xs font-mono">{newKey}</code>
            <Button variant="secondary" size="sm" icon={copied ? Check : Copy} onClick={() => copy(newKey)}>{copied ? 'Copied' : 'Copy'}</Button>
          </div>
        </div>
      )}

      {!keys && !error && <p className="text-sm text-text-secondary flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading keys…</p>}
      {keys && keys.length === 0 && <p className="text-sm text-text-secondary">You have no API keys yet.</p>}
      <div className="space-y-2">
        {(keys || []).map((key) => (
          <div key={key.id} className="flex items-center justify-between bg-bg-hover border border-border-subtle rounded-lg px-4 py-3">
            <div>
              <p className="text-sm font-medium">{key.name}</p>
              <p className="text-xs font-mono text-text-tertiary mt-0.5">{key.maskedKey}</p>
              <p className="text-xs text-text-tertiary mt-1">
                Created {formatDate(key.createdAt)} • Last used {formatDate(key.lastUsedAt)}
              </p>
            </div>
            <button type="button" aria-label={`Revoke ${key.name}`} onClick={() => revoke(key)} className="p-2 rounded-md hover:bg-status-failed/10 text-text-tertiary hover:text-status-failed transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </Card>
  )
}

/* ============================================
   DANGER ZONE TAB — these actions have no API yet
   ============================================ */
function DangerZoneTab() {
  return (
    <Card className="max-w-xl border-status-failed/30">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle size={18} className="text-status-failed" />
        <h3 className="font-semibold text-status-failed">Danger Zone</h3>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between py-3 border-b border-border-subtle">
          <div>
            <p className="text-sm font-medium">Export Account Data</p>
            <p className="text-text-tertiary text-xs mt-0.5">Download all your projects and deployment history</p>
          </div>
          <Button variant="secondary" size="sm" disabled title="Not available yet">Coming soon</Button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Delete Account</p>
            <p className="text-text-tertiary text-xs mt-0.5">Permanently delete your account and all associated data</p>
          </div>
          <Button variant="danger" size="sm" disabled title="Not available yet">Coming soon</Button>
        </div>
      </div>
    </Card>
  )
}

export default Settings
