import { useState, type FormEvent } from 'react'
import { api } from '../../lib/api'

export function AdminSettingsPage() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setMessage(null)
    setError(null)
    if (next !== confirm) {
      setError('New passwords do not match')
      return
    }
    if (next.length < 6) {
      setError('New password must be at least 6 characters')
      return
    }
    setSaving(true)
    try {
      await api.changePassword(current, next)
      setMessage('Password updated successfully.')
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change password')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-md">
      <h1 className="font-display text-2xl text-boutique-maroon sm:text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-slate-500">Change your admin password.</p>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-white p-4">
        <label className="block text-sm">
          Current password
          <input
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            className="mt-1 w-full min-h-11 rounded-xl border px-3"
            required
            autoComplete="current-password"
          />
        </label>
        <label className="block text-sm">
          New password
          <input
            type="password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            className="mt-1 w-full min-h-11 rounded-xl border px-3"
            required
            autoComplete="new-password"
          />
        </label>
        <label className="block text-sm">
          Confirm new password
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="mt-1 w-full min-h-11 rounded-xl border px-3"
            required
            autoComplete="new-password"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}
        <button
          type="submit"
          disabled={saving}
          className="min-h-11 w-full rounded-full bg-boutique-maroon text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Update password'}
        </button>
      </form>
    </div>
  )
}