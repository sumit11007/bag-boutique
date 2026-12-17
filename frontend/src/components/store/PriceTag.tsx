import { discountPercent, formatInr, saleAmount, type Product } from '../../lib/api'

export function PriceTag({
  product,
  size = 'md',
  className = '',
}: {
  product: Product
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const mrp = parseFloat(product.selling_price) || 0
  const sale = saleAmount(product)
  const off = discountPercent(product)
  const saleClass = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl' : 'text-lg'

  if (off <= 0 || sale >= mrp) {
    return <p className={`font-bold text-boutique-maroon ${saleClass} ${className}`}>{formatInr(mrp)}</p>
  }

  return (
    <p className={`flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 ${className}`}>
      <span className={`font-bold uppercase tracking-wide text-slate-500 ${size === 'lg' ? 'text-sm' : 'text-[10px]'}`}>MRP</span>
      <span className={`font-bold text-slate-400 line-through ${saleClass}`}>{formatInr(mrp)}</span>
      <span className={`font-bold text-boutique-maroon ${saleClass}`}>{formatInr(sale)}</span>
    </p>
  )
}
