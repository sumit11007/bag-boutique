import { Link } from 'react-router-dom'
import type { Product } from '../../lib/api'
import { formatInr, productImageUrl } from '../../lib/api'

export function ProductCard({ product, onAdd }: { product: Product; onAdd?: () => void }) {
  const img = product.image_url || productImageUrl(null, product.category)
  return (
    <article className="group overflow-hidden rounded-2xl border border-boutique-rose/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/shop/${product.id}`} className="block aspect-[4/5] overflow-hidden bg-boutique-blush">
        <img src={img} alt={product.name} className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
      </Link>
      <div className="p-4">
        <p className="text-xs uppercase tracking-wide text-boutique-gold">{product.category}</p>
        <Link to={`/shop/${product.id}`} className="mt-1 block font-semibold text-boutique-ink hover:text-boutique-maroon">
          {product.name}
        </Link>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-lg font-bold text-boutique-maroon">{formatInr(product.selling_price)}</p>
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              disabled={product.stock_quantity < 1}
              className="rounded-full bg-boutique-maroon px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  )
}