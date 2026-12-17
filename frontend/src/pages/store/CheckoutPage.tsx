import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { api, formatInr } from '../../lib/api'

const SHIPPING = 99

export function CheckoutPage() {
  const { items, subtotal, clear } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    customer_name: user?.name ?? '',
    customer_phone: user?.phone ?? '',
    customer_email: user?.email ?? '',
    address_line: '',
    city: '',
    state: '',
    pincode: '',
    payment_method: 'cod' as 'cod' | 'online',
    notes: '',
  })

  if (!items.length) {
    return (
      <main className="p-8 text-center">
        <p>Your cart is empty.</p>
        <Link to="/shop">Shop now</Link>
      </main>
    )
  }

  const total = subtotal + SHIPPING

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await api.checkout({
        items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        customer_email: form.customer_email || undefined,
        address_line: form.address_line,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        payment_method: form.payment_method,
        notes: form.notes || undefined,
      })
      if (form.payment_method === 'online') {
        await api.payOrder(res.order_number)
      }
      clear()
      navigate(`/order-success?order=${encodeURIComponent(res.order_number)}&total=${res.total}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-2">
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-boutique-rose bg-white p-6">
        <h1 className="font-display text-3xl text-boutique-maroon">Checkout</h1>
        <p className="text-sm text-slate-600">No account required. Registered users can sign in to save details.</p>
        {!user && (
          <p className="text-sm">
            <Link to="/account/register" className="font-semibold text-boutique-maroon">
              Create an account
            </Link>{' '}
            (optional)
          </p>
        )}
        <Field label="Full name" value={form.customer_name} onChange={(v) => setForm((f) => ({ ...f, customer_name: v }))} required />
        <Field label="WhatsApp number" value={form.customer_phone} onChange={(v) => setForm((f) => ({ ...f, customer_phone: v }))} required />
        <Field label="Email (optional)" value={form.customer_email} onChange={(v) => setForm((f) => ({ ...f, customer_email: v }))} />
        <Field label="Address" value={form.address_line} onChange={(v) => setForm((f) => ({ ...f, address_line: v }))} required />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="City" value={form.city} onChange={(v) => setForm((f) => ({ ...f, city: v }))} required />
          <Field label="State" value={form.state} onChange={(v) => setForm((f) => ({ ...f, state: v }))} required />
          <Field label="PIN code" value={form.pincode} onChange={(v) => setForm((f) => ({ ...f, pincode: v }))} required />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Payment</p>
          <div className="flex gap-2">
            {(['cod', 'online'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setForm((f) => ({ ...f, payment_method: m }))}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${
                  form.payment_method === m ? 'bg-boutique-maroon text-white' : 'bg-boutique-blush'
                }`}
              >
                {m === 'cod' ? 'Cash on delivery' : 'Pay online'}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <p className="text-xs leading-relaxed text-slate-600">
          We deliver this order only after you confirm it on WhatsApp at +91 86172 17871. By placing it you agree to
          the{' '}
          <Link to="/terms" className="font-semibold text-boutique-maroon underline">
            terms
          </Link>
          ,{' '}
          <Link to="/privacy" className="font-semibold text-boutique-maroon underline">
            privacy policy
          </Link>
          , and{' '}
          <Link to="/shipping-returns" className="font-semibold text-boutique-maroon underline">
            shipping and returns
          </Link>
          .
        </p>
        <button type="submit" disabled={busy} className="w-full rounded-full bg-boutique-gold py-3 font-bold text-boutique-maroon disabled:opacity-50">
          {busy ? 'Placing order…' : 'Place order & pay'}
        </button>
      </form>
      <aside className="rounded-2xl bg-boutique-maroon p-6 text-white">
        <h2 className="font-display text-2xl">Order summary</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.product.id} className="flex justify-between">
              <span>
                {i.product.name} × {i.quantity}
              </span>
              <span>{formatInr(parseFloat(i.product.selling_price) * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-white/20 pt-4 text-sm">
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{formatInr(SHIPPING)}</span>
          </div>
          <div className="mt-2 flex justify-between text-lg font-bold text-boutique-gold">
            <span>Total</span>
            <span>{formatInr(total)}</span>
          </div>
        </div>
      </aside>
    </main>
  )
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <input
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-boutique-rose px-3 py-2"
      />
    </label>
  )
}