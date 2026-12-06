import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Product } from '../lib/api'

export type CartItem = { product: Product; quantity: number }

type CartCtx = {
  items: CartItem[]
  add: (product: Product, qty?: number) => void
  setQty: (productId: number, qty: number) => void
  remove: (productId: number) => void
  clear: () => void
  count: number
  subtotal: number
}

const CartContext = createContext<CartCtx | null>(null)
const STORAGE_KEY = 'sneha_cart_v1'

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as CartItem[]) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const value = useMemo<CartCtx>(() => {
    const add = (product: Product, qty = 1) => {
      setItems((prev) => {
        const hit = prev.find((x) => x.product.id === product.id)
        if (hit) {
          return prev.map((x) =>
            x.product.id === product.id ? { ...x, quantity: Math.min(x.quantity + qty, product.stock_quantity) } : x,
          )
        }
        return [...prev, { product, quantity: Math.min(qty, product.stock_quantity) }]
      })
    }
    const setQty = (productId: number, qty: number) => {
      if (qty < 1) {
        setItems((p) => p.filter((x) => x.product.id !== productId))
        return
      }
      setItems((p) => p.map((x) => (x.product.id === productId ? { ...x, quantity: qty } : x)))
    }
    const remove = (productId: number) => setItems((p) => p.filter((x) => x.product.id !== productId))
    const clear = () => setItems([])
    const count = items.reduce((s, i) => s + i.quantity, 0)
    const subtotal = items.reduce((s, i) => s + parseFloat(i.product.selling_price) * i.quantity, 0)
    return { items, add, setQty, remove, clear, count, subtotal }
  }, [items])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart outside provider')
  return ctx
}