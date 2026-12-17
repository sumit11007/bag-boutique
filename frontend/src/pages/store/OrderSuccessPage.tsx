import { Link, useSearchParams } from 'react-router-dom'
import { formatInr } from '../../lib/api'

export function OrderSuccessPage() {
  const [params] = useSearchParams()
  const order = params.get('order')
  const total = params.get('total')

  return (
    <main className="mx-auto max-w-lg px-4 py-16 text-center">
      <p className="text-4xl">✨</p>
      <h1 className="mt-4 font-display text-3xl text-boutique-maroon">Thank you for your order</h1>
      {order && <p className="mt-2 text-sm text-slate-600">Order {order}</p>}
      {total && <p className="mt-1 font-bold text-boutique-maroon">{formatInr(total)}</p>}
      <p className="mt-4 text-sm text-slate-600">
        We deliver only after you confirm this order on WhatsApp.{' '}
        <a href="https://wa.me/918617217871" className="font-semibold text-boutique-maroon underline">
          Message +91 86172 17871
        </a>
        .
      </p>
      <Link to="/shop" className="mt-8 inline-block rounded-full bg-boutique-maroon px-6 py-3 text-sm font-semibold text-white">
        Continue shopping
      </Link>
    </main>
  )
}