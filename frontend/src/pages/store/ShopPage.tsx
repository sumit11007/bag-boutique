import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductCard } from '../../components/store/ProductCard'
import { useCart } from '../../context/CartContext'
import { api, CATEGORIES, type Product } from '../../lib/api'

export function ShopPage() {
  const [params, setParams] = useSearchParams()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const { add } = useCart()

  const filters = useMemo(
    () => ({
      q: params.get('q') ?? '',
      category: params.get('category') ?? 'all',
      sort: params.get('sort') ?? 'newest',
      view: params.get('view') ?? 'grid',
      min: params.get('min') ?? '',
      max: params.get('max') ?? '',
    }),
    [params],
  )

  useEffect(() => {
    setLoading(true)
    const p = new URLSearchParams()
    if (filters.q) p.set('q', filters.q)
    if (filters.category !== 'all') p.set('category', filters.category)
    if (filters.sort) p.set('sort', filters.sort)
    if (filters.min) p.set('min_price', filters.min)
    if (filters.max) p.set('max_price', filters.max)
    api.products(p)
      .then(setProducts)
      .finally(() => setLoading(false))
  }, [filters])

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value) next.delete(key)
    else next.set(key, value)
    setParams(next)
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-4xl text-boutique-maroon">Shop Bags</h1>
      <p className="mt-2 text-slate-600">Filter by style, price, and sort your favorites.</p>

      <FilterBar filters={filters} setFilter={setFilter} />

      <div className="mt-4 flex items-center justify-between text-sm">
        <span>{products.length} products</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => setFilter('view', 'grid')} className={filters.view === 'grid' ? 'font-bold' : ''}>
            Grid
          </button>
          <button type="button" onClick={() => setFilter('view', 'list')} className={filters.view === 'list' ? 'font-bold' : ''}>
            List
          </button>
        </div>
      </div>

      {loading ? (
        <p className="mt-10 text-center text-slate-500">Loading collection…</p>
      ) : (
        <ProductRegion products={products} view={filters.view} onAdd={add} />
      )}
    </main>
  )
}

function FilterBar({
  filters,
  setFilter,
}: {
  filters: { q: string; category: string; sort: string; min: string; max: string }
  setFilter: (k: string, v: string) => void
}) {
  return (
    <div className="mt-6 grid gap-3 rounded-2xl border border-boutique-rose bg-white p-4 md:grid-cols-5">
      <input
        value={filters.q}
        onChange={(e) => setFilter('q', e.target.value)}
        placeholder="Search bags…"
        className="rounded-xl border border-boutique-rose px-3 py-2 text-sm md:col-span-2"
      />
      <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)} className="rounded-xl border px-3 py-2 text-sm">
        {CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <select value={filters.sort} onChange={(e) => setFilter('sort', e.target.value)} className="rounded-xl border px-3 py-2 text-sm">
        <option value="newest">Newest</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
        <option value="name">Name</option>
      </select>
      <div className="flex gap-2">
        <input
          value={filters.min}
          onChange={(e) => setFilter('min', e.target.value)}
          placeholder="Min"
          className="w-full rounded-xl border px-2 py-2 text-sm"
        />
        <input
          value={filters.max}
          onChange={(e) => setFilter('max', e.target.value)}
          placeholder="Max"
          className="w-full rounded-xl border px-2 py-2 text-sm"
        />
      </div>
    </div>
  )
}

function ProductRegion({
  products,
  view,
  onAdd,
}: {
  products: Product[]
  view: string
  onAdd: (p: Product) => void
}) {
  if (view === 'list') {
    return (
      <div className="mt-6 space-y-2">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} layout="list" onAdd={() => onAdd(p)} />
        ))}
      </div>
    )
  }
  return (
    <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} layout="compact" onAdd={() => onAdd(p)} />
      ))}
    </div>
  )
}