import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MiniBarChart } from '../../components/admin/MiniBarChart'
import { api, formatInr, type AdminAnalytics } from '../../lib/api'

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<{ products: number; orders: number; shop: string } | null>(null)
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [chartMetric, setChartMetric] = useState<'revenue' | 'profit'>('revenue')

  useEffect(() => {
    api.adminSummary().then(setSummary)
    api.adminAnalytics().then(setAnalytics)
  }, [])

  const all = analytics?.all_time

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl text-boutique-maroon sm:text-3xl">{summary?.shop ?? 'Admin'}</h1>
        <p className="mt-1 text-sm text-slate-500">Sales, profit, and inventory at a glance</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total revenue" value={all ? formatInr(all.revenue) : '—'} hint="Online + offline" />
        <KpiCard label="Total profit" value={all ? formatInr(all.profit) : '—'} hint="After product cost" accent />
        <KpiCard label="Today" value={analytics ? formatInr(analytics.today.revenue) : '—'} hint={`Profit ${analytics ? formatInr(analytics.today.profit) : '—'}`} />
        <KpiCard label="This month" value={analytics ? formatInr(analytics.month.revenue) : '—'} hint={`${analytics?.month.transactions ?? 0} sales`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-semibold text-boutique-maroon">Last 14 days</h2>
            <div className="flex rounded-full border p-0.5 text-xs">
              <ChartToggle active={chartMetric === 'revenue'} onClick={() => setChartMetric('revenue')}>
                Revenue
              </ChartToggle>
              <ChartToggle active={chartMetric === 'profit'} onClick={() => setChartMetric('profit')}>
                Profit
              </ChartToggle>
            </div>
          </div>
          {analytics?.daily_chart?.length ? (
            <MiniBarChart data={analytics.daily_chart} metric={chartMetric} />
          ) : (
            <p className="text-sm text-slate-500">No sales yet — chart appears after your first sale.</p>
          )}
        </section>

        <section className="rounded-2xl border bg-white p-4">
          <h2 className="font-semibold text-boutique-maroon">Top products</h2>
          <ul className="mt-3 space-y-2">
            {(analytics?.top_products ?? []).map((p) => (
              <li key={p.name} className="flex justify-between text-sm">
                <span className="truncate pr-2">{p.name}</span>
                <span className="shrink-0 font-medium text-boutique-maroon">
                  {formatInr(p.revenue)} · {p.quantity} sold
                </span>
              </li>
            ))}
            {!analytics?.top_products?.length && <li className="text-sm text-slate-500">No sales data yet.</li>}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border bg-white p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-boutique-maroon">Recent sales</h2>
          <Link to="/admin/orders" className="text-sm text-boutique-maroon underline">
            All orders
          </Link>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="pb-2 pr-2 font-medium">Ref</th>
                <th className="pb-2 pr-2 font-medium">Type</th>
                <th className="pb-2 pr-2 font-medium">Details</th>
                <th className="pb-2 pr-2 font-medium">Revenue</th>
                <th className="pb-2 font-medium">Profit</th>
              </tr>
            </thead>
            <tbody>
              {(analytics?.recent_records ?? []).map((r) => (
                <tr key={`${r.kind}-${r.id}`} className="border-b border-slate-100">
                  <td className="py-2 pr-2 font-mono text-xs">{r.ref}</td>
                  <td className="py-2 pr-2 capitalize">{r.kind}</td>
                  <td className="py-2 pr-2">{r.label}</td>
                  <td className="py-2 pr-2">{formatInr(r.revenue)}</td>
                  <td className="py-2 text-boutique-gold">{formatInr(r.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!analytics?.recent_records?.length && <p className="mt-2 text-sm text-slate-500">Record offline sales from Products or wait for online orders.</p>}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Products" value={summary?.products ?? 0} to="/admin/products" />
        <StatCard label="Online orders" value={all?.online_orders ?? summary?.orders ?? 0} to="/admin/orders" />
        <StatCard label="Offline sales" value={all?.offline_sales ?? 0} to="/admin/products" />
      </div>
    </div>
  )
}

function ChartToggle({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 ${active ? 'bg-boutique-maroon text-white' : 'text-slate-600'}`}
    >
      {children}
    </button>
  )
}

function KpiCard({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${accent ? 'border-boutique-gold bg-boutique-blush/50' : 'bg-white'}`}>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-boutique-maroon sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

function StatCard({ label, value, to }: { label: string; value: number; to: string }) {
  return (
    <Link to={to} className="rounded-2xl border border-boutique-rose bg-white p-5 shadow-sm hover:border-boutique-gold">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-boutique-maroon">{value}</p>
    </Link>
  )
}