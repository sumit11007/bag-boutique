import { Link } from 'react-router-dom'
import type { Product } from '../../lib/api'
import { productImageUrl } from '../../lib/api'
import { PriceTag } from './PriceTag'

export function ProductCard({
  product,
  onAdd,
  layout = 'card',
}: {
  product: Product
  onAdd?: () => void
  layout?: 'card' | 'compact' | 'list'
}) {
  const img = product.image_url || productImageUrl(null, product.category)
  if (layout === 'list') return <ListRow product={product} img={img} onAdd={onAdd} />
  const compact = layout === 'compact'
  return (
    <article className="group overflow-hidden rounded-xl border border-boutique-rose/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/shop/${product.id}`}
        className={`block overflow-hidden bg-boutique-blush ${compact ? 'aspect-[4/3]' : 'aspect-[4/5]'}`}
      >
        <img src={img} alt={product.name} className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
      </Link>
      <div className={compact ? 'p-2' : 'p-4'}>
        <p className={`uppercase tracking-wide text-boutique-gold ${compact ? 'text-[10px]' : 'text-xs'}`}>{product.category}</p>
        <Link
          to={`/shop/${product.id}`}
          className={`block font-semibold text-boutique-ink hover:text-boutique-maroon ${compact ? 'mt-0.5 line-clamp-2 text-sm leading-tight' : 'mt-1'}`}
        >
          {product.name}
        </Link>
        <div className={`flex items-center justify-between gap-2 ${compact ? 'mt-1.5' : 'mt-3'}`}>
          <PriceTag product={product} size={compact ? 'sm' : 'md'} className="min-w-0 flex-1" />
          {onAdd && <AddButton onAdd={onAdd} disabled={product.stock_quantity < 1} compact={compact} />}
        </div>
      </div>
    </article>
  )
}

function ListRow({ product, img, onAdd }: { product: Product; img: string; onAdd?: () => void }) {
  return (
    <article className="flex items-center gap-3 rounded-xl border border-boutique-rose/80 bg-white p-2 shadow-sm">
      <Link to={`/shop/${product.id}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-boutique-blush sm:h-[4.5rem] sm:w-[4.5rem]">
        <img src={img} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-wide text-boutique-gold">{product.category}</p>
        <Link to={`/shop/${product.id}`} className="block truncate text-sm font-semibold text-boutique-ink hover:text-boutique-maroon">
          {product.name}
        </Link>
        <PriceTag product={product} size="sm" />
      </div>
      {onAdd && <AddButton onAdd={onAdd} disabled={product.stock_quantity < 1} compact />}
    </article>
  )
}

function AddButton({ onAdd, disabled, compact }: { onAdd: () => void; disabled: boolean; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={disabled}
      className={`shrink-0 rounded-full bg-boutique-maroon font-bold text-white disabled:opacity-40 ${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'}`}
    >
      Add
    </button>
  )
}