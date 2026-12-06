import { useEffect, useState } from 'react'
import { api, formatInr } from '../../lib/api'

type Order = Awaited<ReturnType<typeof api.adminOrders>>[number]

const CANCEL_PRESETS = [
  'Customer requested cancellation',
  'Out of stock / item unavailable',
  'Unable to deliver to this address',
  'Payment issue',
  'Duplicate order',
]

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])

  const load = () => api.adminOrders().then(setOrders)
  useEffect(() => {
    load()
  }, [])

  const setStatus = async (id: number, status: string) => {
    await api.updateOrderStatus(id, status)
    load()
  }

  return (
    <div>
      <h1 className="font-display text-2xl text-boutique-maroon sm:text-3xl">Orders</h1>
      <p className="mt-1 text-sm text-slate-500">Cancel delivery orders with a reason — stock is put back automatically.</p>
      <ul className="mt-6 space-y-3">
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} onStatus={setStatus} onCancelled={load} />
        ))}
        {!orders.length && <li className="text-sm text-slate-500">No orders yet.</li>}
      </ul>
    </div>
  )
}

function OrderCard({
  order,
  onStatus,
  onCancelled,
}: {
  order: Order
  onStatus: (id: number, status: string) => void
  onCancelled: () => void
}) {
  const [showCancel, setShowCancel] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const cancelled = order.status === 'cancelled'

  const submitCancel = async () => {
    const text = reason.trim()
    if (text.length < 5) return
    setSaving(true)
    try {
      await api.cancelOrder(order.id, text)
      setShowCancel(false)
      setReason('')
      onCancelled()
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Could not cancel')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="rounded-2xl border bg-white p-4 text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <p className="font-semibold">{order.order_number}</p>
          <p>
            {order.customer_name} · {order.customer_phone}
          </p>
        </div>
        <div className="text-right">
          <p className="font-bold text-boutique-maroon">{formatInr(order.total)}</p>
          <p className="text-xs text-slate-500 capitalize">
            {order.status} · {order.payment_status} · {order.payment_method}
          </p>
        </div>
      </div>

      {cancelled && order.cancel_reason && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
          <p className="font-semibold">Cancellation reason</p>
          <p className="mt-1 whitespace-pre-wrap">{order.cancel_reason}</p>
          {order.cancelled_at && (
            <p className="mt-1 text-red-700/80">{new Date(order.cancelled_at).toLocaleString()}</p>
          )}
        </div>
      )}

      {!cancelled && (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            {['confirmed', 'shipped', 'delivered'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onStatus(order.id, s)}
                className="min-h-9 rounded-full bg-boutique-blush px-3 py-1 text-xs capitalize"
              >
                Mark {s}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCancel((v) => !v)}
              className="min-h-9 rounded-full border border-red-300 px-3 py-1 text-xs font-medium text-red-700"
            >
              Cancel order…
            </button>
          </div>

          {showCancel && (
            <div className="mt-3 space-y-2 rounded-xl border border-red-200 bg-red-50/50 p-3">
              <p className="text-xs font-semibold text-red-900">Reason for cancellation (required)</p>
              <div className="flex flex-wrap gap-1">
                {CANCEL_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setReason(p)}
                    className="rounded-full border border-red-200 bg-white px-2 py-1 text-[10px] text-red-800"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="e.g. Customer called — wrong size, cannot ship in time"
                className="w-full rounded-lg border px-2 py-1.5 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving || reason.trim().length < 5}
                  onClick={submitCancel}
                  className="min-h-10 flex-1 rounded-full bg-red-700 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Cancelling…' : 'Confirm cancellation'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCancel(false)
                    setReason('')
                  }}
                  className="min-h-10 rounded-full border px-4 text-xs"
                >
                  Back
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </li>
  )
}