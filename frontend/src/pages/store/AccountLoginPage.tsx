import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function AccountLoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const user = await login(email, password)
      if (user.role === 'customer') navigate('/')
      else if (user.role === 'admin') navigate('/admin')
      else if (user.role === 'super_admin') navigate('/super')
      else navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-display text-3xl text-boutique-maroon">Customer sign in</h1>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-white p-6">
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
        <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border px-3 py-2" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="w-full rounded-full bg-boutique-maroon py-3 text-white">
          Sign in
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        New here?{' '}
        <Link to="/account/register" className="font-semibold text-boutique-maroon">
          Register
        </Link>
      </p>
    </main>
  )
}