import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { PriceTag } from '../../components/store/PriceTag'
import { formatInr, productImageUrl } from '../../lib/api'

const SHIPPING = 99

export function CartPage() {
  const { items, setQty, remove, subtotal } = useCart()
  const total = subtotal + (items.length ? SHIPPING : 0)

  if (!items.length) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-boutique-maroon">Your cart is empty</h1>
        <Link to="/shop" className="mt-4 inline-block text-boutique-gold underline">
          Continue shopping
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-display text-3xl text-boutique-maroon">Shopping cart</h1>
      <ul className="mt-6 space-y-4">
        {items.map(({ product, quantity }) => (
          <li key={product.id} className="flex gap-4 rounded-2xl border border-boutique-rose bg-white p-4">
            <img
              src={product.image_url || productImageUrl(null, product.category)}
              alt=""
              className="h-24 w-24 rounded-xl object-cover"
            />
            <div className="flex-1">
              <p className="font-semibold">{product.name}</p>
              <PriceTag product={product} size="sm" />
              <LineControls productId={product.id} quantity={quantity} max={product.stock_quantity} setQty={setQty} remove={remove} />
            </div>
          </li>
        ))}
      </ul>
      <CartSummary subtotal={subtotal} total={total} shipping={SHIPPING} />
    </main>
  )
}

function LineControls({
  productId,
  quantity,
  max,
  setQty,
  remove,
}: {
  productId: number
  quantity: number
  max: number
  setQty: (id: number, q: number) => void
  remove: (id: number) => void
}) {
  return (
    <div className="mt-2 flex items-center gap-2 text-sm">
      <input
        type="number"
        min={1}
        max={max}
        value={quantity}
        onChange={(e) => setQty(productId, Number(e.target.value))}
        className="w-16 rounded border px-2 py-1"
      />
      <button type="button" onClick={() => remove(productId)} className="text-red-600">
        Remove
      </button>
    </div>
  )
}

function CartSummary({ subtotal, total, shipping }: { subtotal: number; total: number; shipping: number }) {
  return (
    <aside className="mt-8 rounded-2xl bg-boutique-maroon p-6 text-white">
      <div className="flex justify-between text-sm">
        <span>Subtotal</span>
        <span>{formatInr(subtotal)}</span>
      </div>
      <div className="mt-2 flex justify-between text-sm">
        <span>Shipping</span>
        <span>{formatInr(shipping)}</span>
      </div>
      <div className="mt-4 flex justify-between text-lg font-bold">
        <span>Total</span>
        <span className="text-boutique-gold">{formatInr(total)}</span>
      </div>
      <Link to="/checkout" className="mt-6 block rounded-full bg-boutique-gold py-3 text-center font-bold text-boutique-maroon">
        Checkout
      </Link>
    </aside>
  )
}