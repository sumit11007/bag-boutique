import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { PriceTag } from '../../components/store/PriceTag'
import { api, productImageUrl, type Product } from '../../lib/api'

export function ProductDetailPage() {
  const { id } = useParams()
  const [product, setProduct] = useState<Product | null>(null)
  const [qty, setQty] = useState(1)
  const { add } = useCart()

  useEffect(() => {
    if (!id) return
    api.product(Number(id)).then(setProduct).catch(() => setProduct(null))
  }, [id])

  if (!product) {
    return <p className="p-8 text-center text-slate-500">Loading product…</p>
  }

  const img = product.image_url || productImageUrl(null, product.category)

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2">
      <div className="overflow-hidden rounded-3xl border border-boutique-rose bg-boutique-blush">
        <img src={img} alt={product.name} className="aspect-square w-full object-cover" />
      </div>
      <MainDetails product={product} qty={qty} setQty={setQty} onAdd={() => add(product, qty)} />
    </main>
  )
}

function MainDetails({
  product,
  qty,
  setQty,
  onAdd,
}: {
  product: Product
  qty: number
  setQty: (n: number) => void
  onAdd: () => void
}) {
  return (
    <div>
      <p className="text-sm uppercase tracking-wide text-boutique-gold">{product.category}</p>
      <h1 className="font-display text-4xl text-boutique-maroon">{product.name}</h1>
      {product.bag_code && (
        <p className="mt-1 font-mono text-sm text-slate-500">Bag code: {product.bag_code}</p>
      )}
      <div className="mt-4">
        <PriceTag product={product} size="lg" />
      </div>
      <p className="mt-4 leading-relaxed text-slate-700">{product.description}</p>
      <p className="mt-2 text-sm text-slate-500">{product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of stock'}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          type="number"
          min={1}
          max={product.stock_quantity}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="w-20 rounded-xl border px-3 py-2"
        />
        <button
          type="button"
          disabled={product.stock_quantity < 1}
          onClick={onAdd}
          className="rounded-full bg-boutique-maroon px-6 py-3 text-sm font-semibold text-white disabled:opacity-40"
        >
          Add to cart
        </button>
        <Link to="/cart" className="text-sm font-semibold text-boutique-gold">
          Go to cart →
        </Link>
      </div>
    </div>
  )
}