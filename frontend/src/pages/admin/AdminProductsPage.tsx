import { useEffect, useState, type FormEvent } from 'react'
import { MobileImageUpload } from '../../components/ui/MobileImageUpload'
import { formatInr, api, CATEGORIES, productImageUrl, type Product } from '../../lib/api'

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'handbag',
    purchase_price: '',
    selling_price: '',
    stock_quantity: '5',
  })
  const [newImageFile, setNewImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingId, setUploadingId] = useState<number | null>(null)

  const load = () => api.adminProducts().then(setProducts)

  useEffect(() => {
    load()
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const created = await api.createProduct({
        name: form.name,
        description: form.description,
        category: form.category,
        purchase_price: Number(form.purchase_price || 0),
        selling_price: Number(form.selling_price),
        stock_quantity: Number(form.stock_quantity),
        is_published: true,
      })
      if (newImageFile) {
        await api.uploadImage(created.id, newImageFile)
      }
      setShowForm(false)
      setNewImageFile(null)
      setForm({
        name: '',
        description: '',
        category: 'handbag',
        purchase_price: '',
        selling_price: '',
        stock_quantity: '5',
      })
      load()
    } finally {
      setSaving(false)
    }
  }

  const upload = async (id: number, file: File) => {
    setUploadingId(id)
    try {
      await api.uploadImage(id, file)
      await load()
    } finally {
      setUploadingId(null)
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl text-boutique-maroon sm:text-3xl">Products</h1>
          <p className="text-sm text-slate-500">Set buy & sell price. Record shop sales to drop stock.</p>
        </div>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="min-h-11 rounded-full bg-boutique-maroon px-5 text-sm text-white">
          {showForm ? 'Cancel' : 'Add product'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={save} className="mt-4 space-y-3 rounded-2xl border bg-white p-4">
          <ProductFields form={form} setForm={setForm} />
          <div className="rounded-xl border border-dashed border-boutique-rose bg-boutique-blush/40 p-3">
            <p className="mb-2 text-sm font-semibold text-boutique-maroon">Product photo</p>
            <MobileImageUpload disabled={saving} onSelect={setNewImageFile} />
            {newImageFile && (
              <RemovePhotoButton
                onRemove={() => setNewImageFile(null)}
                label="Remove photo"
                className="mt-2"
              />
            )}
          </div>
          <button type="submit" disabled={saving} className="min-h-11 w-full rounded-full bg-boutique-gold py-2 font-bold text-boutique-maroon disabled:opacity-50">
            {saving ? 'Saving…' : 'Save product'}
          </button>
        </form>
      )}

      <div className="mt-6 space-y-4">
        {products.map((p) => (
          <ProductRow
            key={p.id}
            product={p}
            uploading={uploadingId === p.id}
            onUpload={upload}
            onSold={load}
            onRemove={load}
          />
        ))}
      </div>
    </div>
  )
}

type ProductForm = {
  name: string
  description: string
  category: string
  purchase_price: string
  selling_price: string
  stock_quantity: string
}

function ProductFields({ form, setForm }: { form: ProductForm; setForm: React.Dispatch<React.SetStateAction<ProductForm>> }) {
  return (
    <FieldsGrid>
      <input placeholder="Name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2" />
      <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2">
        {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <input
        placeholder="Buy price (INR)"
        required
        type="number"
        min={0}
        inputMode="decimal"
        value={form.purchase_price}
        onChange={(e) => setForm((f) => ({ ...f, purchase_price: e.target.value }))}
        className="min-h-11 rounded-xl border px-3 py-2"
      />
      <input
        placeholder="Selling price (INR)"
        required
        type="number"
        min={0}
        inputMode="decimal"
        value={form.selling_price}
        onChange={(e) => setForm((f) => ({ ...f, selling_price: e.target.value }))}
        className="min-h-11 rounded-xl border px-3 py-2"
      />
      <input placeholder="Stock" type="number" inputMode="numeric" value={form.stock_quantity} onChange={(e) => setForm((f) => ({ ...f, stock_quantity: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2" />
      <textarea placeholder="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2 md:col-span-2" rows={3} />
    </FieldsGrid>
  )
}

function FieldsGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 md:grid-cols-2">{children}</div>
}

function ProductRow({
  product,
  uploading,
  onUpload,
  onSold,
  onRemove,
}: {
  product: Product
  uploading: boolean
  onUpload: (id: number, f: File) => void
  onSold: () => void
  onRemove: () => void
}) {
  return (
    <AdminProductCard
      product={product}
      uploading={uploading}
      onUpload={onUpload}
      onSold={onSold}
      onRemove={onRemove}
    />
  )
}

function RemovePhotoButton({
  onRemove,
  label,
  className = '',
}: {
  onRemove: () => void
  label?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className={`min-h-9 rounded-full border border-red-300 px-3 text-xs font-semibold text-red-700 ${className}`}
    >
      {label ?? 'Remove photo'}
    </button>
  )
}

function AdminProductCard({
  product,
  uploading,
  onUpload,
  onSold,
  onRemove,
}: {
  product: Product
  uploading: boolean
  onUpload: (id: number, f: File) => void
  onSold: () => void
  onRemove: () => void
}) {
  const [showSale, setShowSale] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [qty, setQty] = useState('1')
  const [sellPrice, setSellPrice] = useState(product.selling_price)
  const [pay, setPay] = useState('cash')
  const [selling, setSelling] = useState(false)
  const [saleMsg, setSaleMsg] = useState<string | null>(null)

  const buy = product.purchase_price ? parseFloat(product.purchase_price) : 0
  const sell = parseFloat(sellPrice || product.selling_price)
  const estProfit = (sell - buy) * (parseInt(qty, 10) || 0)

  const removeProduct = async () => {
    const ok = window.confirm(`Remove "${product.name}" from your list? It will be hidden from the shop too.`)
    if (!ok) return
    setRemoving(true)
    try {
      await api.deleteProduct(product.id)
      onRemove()
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Could not remove product')
    } finally {
      setRemoving(false)
    }
  }

  const submitSale = async () => {
    const quantity = parseInt(qty, 10)
    if (!quantity || quantity < 1) return
    setSelling(true)
    setSaleMsg(null)
    try {
      const res = await api.recordOfflineSale(product.id, {
        quantity,
        selling_price: sellPrice ? Number(sellPrice) : undefined,
        payment_method: pay,
      })
      setSaleMsg(`Sold · profit ${formatInr(res.profit)}`)
      setShowSale(false)
      onSold()
    } catch (e) {
      setSaleMsg(e instanceof Error ? e.message : 'Sale failed')
    } finally {
      setSelling(false)
    }
  }

  return (
    <div className="rounded-2xl border bg-white p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <img src={product.image_url || productImageUrl(null, product.category)} alt="" className="h-40 w-full rounded-xl object-cover sm:h-20 sm:w-20" />
        <ProductDetails product={product} />
        <div className="w-full sm:max-w-xs">
          <MobileImageUpload disabled={uploading} previewUrl={product.image_url} onSelect={(file) => onUpload(product.id, file)} />
          {uploading && <p className="mt-1 text-xs text-slate-500">Uploading…</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
        <button
          type="button"
          onClick={() => setShowSale((v) => !v)}
          disabled={product.stock_quantity < 1}
          className="min-h-10 rounded-full border border-boutique-maroon px-4 text-sm font-medium text-boutique-maroon disabled:opacity-40"
        >
          {showSale ? 'Cancel sale' : 'Record offline sale'}
        </button>
        <button
          type="button"
          onClick={removeProduct}
          disabled={removing}
          className="min-h-10 rounded-full border border-red-300 px-4 text-sm font-medium text-red-700 disabled:opacity-50"
        >
          {removing ? 'Removing…' : 'Remove from list'}
        </button>
        {saleMsg && <span className="self-center text-sm text-slate-600">{saleMsg}</span>}
      </div>

      {showSale && (
        <div className="mt-3 grid gap-2 rounded-xl bg-boutique-blush/40 p-3 sm:grid-cols-4">
          <input type="number" min={1} max={product.stock_quantity} value={qty} onChange={(e) => setQty(e.target.value)} className="min-h-10 rounded-lg border px-2" placeholder="Qty" />
          <input type="number" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} className="min-h-10 rounded-lg border px-2" placeholder="Sell price" />
          <select value={pay} onChange={(e) => setPay(e.target.value)} className="min-h-10 rounded-lg border px-2">
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
          </select>
          <button type="button" disabled={selling} onClick={submitSale} className="min-h-10 rounded-full bg-boutique-maroon text-sm text-white disabled:opacity-50">
            {selling ? 'Saving…' : `Confirm · est. ${formatInr(estProfit)} profit`}
          </button>
        </div>
      )}
    </div>
  )
}

function ProductDetails({ product }: { product: Product }) {
  const buy = product.purchase_price ? formatInr(product.purchase_price) : '—'
  return (
    <div className="min-w-0 flex-1">
      <p className="font-semibold">{product.name}</p>
      <p className="text-sm text-slate-500">
        {product.bag_code && <span className="font-mono text-boutique-maroon">{product.bag_code} · </span>}
        {product.category} · Buy {buy} · Sell {formatInr(product.selling_price)} · Stock {product.stock_quantity}
      </p>
    </div>
  )
}