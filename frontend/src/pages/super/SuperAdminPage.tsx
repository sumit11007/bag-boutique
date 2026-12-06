import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { api, type User } from '../../lib/api'

export function SuperAdminPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [admins, setAdmins] = useState<User[]>([])
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', shop_name: "Sneha's Bag Boutique" })

  const load = () => api.listAdmins().then(setAdmins)

  useEffect(() => {
    load()
  }, [])

  if (!user || user.role !== 'super_admin') {
    return null
  }

  const create = async (e: FormEvent) => {
    e.preventDefault()
    await api.createAdmin(form)
    setForm({ name: '', email: '', password: '', phone: '', shop_name: form.shop_name })
    load()
  }

  const toggle = async (id: number) => {
    await api.toggleAdmin(id, false)
    load()
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 text-sm">
          <span>{user.email}</span>
          <div className="flex gap-4">
            <Link to="/">Store</Link>
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/admin/login')
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Super admin · All store admins</h1>
        <ul className="mt-6 space-y-2">
          {admins.map((a) => (
            <li key={a.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm">
              <div>
                <p className="font-semibold">{a.name}</p>
                <p className="text-slate-400">
                  {a.email} · {a.shop_name}
                </p>
              </div>
              <button type="button" onClick={() => toggle(a.id)} className="text-xs text-amber-300">
                Deactivate
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={create} className="mt-10 grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-2">
          <p className="md:col-span-2 font-medium">Create new admin</p>
          {(['name', 'email', 'password', 'phone', 'shop_name'] as const).map((field) => (
            <input
              key={field}
              type={field === 'password' ? 'password' : 'text'}
              required={field !== 'phone'}
              placeholder={field.replace('_', ' ')}
              value={form[field]}
              onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
            />
          ))}
          <button type="submit" className="md:col-span-2 rounded-full bg-boutique-gold py-2 font-bold text-slate-950">
            Create admin
          </button>
        </form>
      </main>
    </div>
  )
}