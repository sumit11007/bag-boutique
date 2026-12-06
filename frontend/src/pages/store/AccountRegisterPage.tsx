import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function AccountRegisterPage() {
  const { registerCustomer } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await registerCustomer({ ...form, phone: form.phone || undefined })
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-display text-3xl text-boutique-maroon">Create account</h1>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border bg-white p-6">
        {(['name', 'email', 'phone', 'password'] as const).map((field) => (
          <input
            key={field}
            type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
            required={field !== 'phone'}
            placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
            value={form[field]}
            onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
            className="w-full rounded-xl border px-3 py-2"
          />
        ))}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="w-full rounded-full bg-boutique-maroon py-3 text-white">
          Register
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link to="/account/login">Already have an account?</Link>
      </p>
    </main>
  )
}