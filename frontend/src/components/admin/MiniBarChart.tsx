type Point = { label: string; revenue: number; profit: number }

export function MiniBarChart({ data, metric }: { data: Point[]; metric: 'revenue' | 'profit' }) {
  const values = data.map((d) => (metric === 'revenue' ? d.revenue : d.profit))
  const max = Math.max(...values, 1)

  return (
    <div className="flex h-36 items-end justify-between gap-1">
      {data.map((d) => {
        const v = metric === 'revenue' ? d.revenue : d.profit
        const h = Math.max(4, (v / max) * 112)
        return (
          <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <div
              className={`w-full rounded-t-md ${metric === 'revenue' ? 'bg-boutique-maroon/80' : 'bg-boutique-gold'}`}
              style={{ height: `${h}px` }}
              title={`${d.label}: ₹${v.toFixed(0)}`}
            />
            <span className="truncate text-[9px] text-slate-500">{d.label.split(' ')[0]}</span>
          </div>
        )
      })}
    </div>
  )
}