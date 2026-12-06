import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function AdminLoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const user = await login(username.trim(), password)
      if (user.role === 'super_admin') navigate('/super')
      else if (user.role === 'admin') navigate('/admin')
      else setError('This login is for store admins only')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <h1 className="font-display text-3xl text-boutique-maroon">Store admin</h1>
      <p className="mt-2 text-sm text-slate-500">Sign in to manage products, orders, and inventory.</p>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
        <label className="block text-sm">
          Username
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full min-h-11 rounded-xl border px-3 py-2"
            required
          />
        </label>
        <label className="block text-sm">
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full min-h-11 rounded-xl border px-3 py-2"
            required
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="min-h-11 w-full rounded-full bg-boutique-maroon py-3 font-semibold text-white">
          Sign in
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        <Link to="/" className="text-boutique-maroon underline">
          Back to store
        </Link>
      </p>
    </main>
  )
}