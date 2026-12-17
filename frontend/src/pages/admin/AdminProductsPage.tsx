import { useEffect, useState, type FormEvent } from 'react'
import { MobileImageUpload } from '../../components/ui/MobileImageUpload'
import { formatInr, api, CATEGORIES, discountPercent, productImageUrl, saleAmount, type Product } from '../../lib/api'

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'handbag',
    purchase_price: '',
    selling_price: '',
    discount_percent: '0',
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
        discount_percent: discountValue(form.discount_percent),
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
        discount_percent: '0',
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
          <p className="text-sm text-slate-500">Add a bag, or tap Edit to change the name, MRP, or discount.</p>
        </div>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="min-h-11 rounded-full bg-boutique-maroon px-5 text-sm text-white">
          {showForm ? 'Cancel' : 'Add product'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={save} className="mt-4 space-y-3 rounded-2xl border bg-white p-4">
          <ProductFields form={form} setForm={setForm} />
          <Field label="Photo" hint="Optional. This picture is shown on the shop card.">
            <div className="mt-1 rounded-xl border border-dashed border-boutique-rose bg-boutique-blush/40 p-3">
            <MobileImageUpload disabled={saving} onSelect={setNewImageFile} />
            {newImageFile && (
              <RemovePhotoButton
                onRemove={() => setNewImageFile(null)}
                label="Remove photo"
                className="mt-2"
              />
            )}
            </div>
          </Field>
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
  discount_percent: string
  stock_quantity: string
}

const fieldClass = 'mt-1 w-full min-h-11 rounded-xl border border-slate-200 bg-white px-3 py-2'

function ProductFields({ form, setForm }: { form: ProductForm; setForm: React.Dispatch<React.SetStateAction<ProductForm>> }) {
  const mrp = Number(form.selling_price) || 0
  const off = discountValue(form.discount_percent)
  const sale = off > 0 ? Math.round((mrp * (100 - off)) / 100) : mrp
  return (
    <div className="space-y-3">
      <Field label="Name" hint="The bag name customers see on the shop.">
        <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={fieldClass} />
      </Field>
      <Field label="Category" hint="Pick the style. This is the filter on the shop.">
        <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className={fieldClass}>
          {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Description" hint="A short line about the bag. Leave blank if you do not need one.">
        <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={fieldClass} rows={2} />
      </Field>
      <Field label="Buy price" hint="What you paid. Customers never see this.">
        <input required type="number" min={0} inputMode="decimal" value={form.purchase_price} onChange={(e) => setForm((f) => ({ ...f, purchase_price: e.target.value }))} className={fieldClass} />
      </Field>
      <Field label="MRP" hint="Price before discount. Example: 100.">
        <input required type="number" min={0} inputMode="decimal" value={form.selling_price} onChange={(e) => setForm((f) => ({ ...f, selling_price: e.target.value }))} className={fieldClass} />
      </Field>
      <Field label="Discount %" hint="Type 10 for 10% off. Type 0 if there is no discount. MRP 100 and 10% shows as MRP ₹100 ₹90.">
        <input type="number" min={0} max={100} inputMode="numeric" value={form.discount_percent} onChange={(e) => setForm((f) => ({ ...f, discount_percent: e.target.value }))} className={fieldClass} />
      </Field>
      <Field label="Stock" hint="How many you can sell. 0 means out of stock.">
        <input type="number" min={0} inputMode="numeric" value={form.stock_quantity} onChange={(e) => setForm((f) => ({ ...f, stock_quantity: e.target.value }))} className={fieldClass} />
      </Field>
      {mrp > 0 && (
        <p className="rounded-xl bg-white px-3 py-2 text-sm text-slate-600">
          Shop shows{' '}
          {off > 0 ? (
            <>
              <span className="font-bold text-slate-500">MRP</span>{' '}
              <span className="font-bold text-slate-400 line-through">{formatInr(mrp)}</span>{' '}
              <span className="font-bold text-boutique-maroon">{formatInr(sale)}</span>
            </>
          ) : (
            <span className="font-bold text-boutique-maroon">{formatInr(mrp)}</span>
          )}
        </p>
      )}
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-boutique-ink">{label}</span>
      <span className="mt-0.5 block text-xs leading-snug text-slate-500">{hint}</span>
      {children}
    </label>
  )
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
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState<ProductForm | null>(null)
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const [showUndo, setShowUndo] = useState(false)
  const [sales, setSales] = useState<OfflineSaleRow[]>([])
  const [salesLoading, setSalesLoading] = useState(false)
  const [undoingId, setUndoingId] = useState<number | null>(null)
  const [pendingUndoId, setPendingUndoId] = useState<number | null>(null)
  const [confirmRestock, setConfirmRestock] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const [restocking, setRestocking] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [qty, setQty] = useState('1')
  const [sellPrice, setSellPrice] = useState(String(saleAmount(product)))
  const [pay, setPay] = useState('cash')
  const [selling, setSelling] = useState(false)
  const [saleMsg, setSaleMsg] = useState<string | null>(null)

  const buy = product.purchase_price ? parseFloat(product.purchase_price) : 0
  const sell = parseFloat(sellPrice || product.selling_price)
  const estProfit = (sell - buy) * (parseInt(qty, 10) || 0)

  const openEdit = () => {
    setShowSale(false)
    setShowUndo(false)
    setEditError(null)
    setEditForm({
      name: product.name,
      description: product.description ?? '',
      category: product.category,
      purchase_price: product.purchase_price ?? '',
      selling_price: product.selling_price,
      discount_percent: String(discountPercent(product)),
      stock_quantity: String(product.stock_quantity),
    })
    setEditing(true)
  }

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editForm) return
    if (!editForm.name.trim()) {
      setEditError('Enter a name before saving.')
      return
    }
    if (!editForm.selling_price || Number(editForm.selling_price) < 0) {
      setEditError('Enter a selling price before saving.')
      return
    }
    setEditSaving(true)
    setEditError(null)
    try {
      await api.updateProduct(product.id, {
        name: editForm.name,
        description: editForm.description,
        category: editForm.category,
        purchase_price: Number(editForm.purchase_price || 0),
        selling_price: Number(editForm.selling_price),
        discount_percent: discountValue(editForm.discount_percent),
        stock_quantity: Number(editForm.stock_quantity),
      })
      setEditing(false)
      setSaleMsg('Saved. Name, description, and stock are updated.')
      onSold()
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Could not save changes')
    } finally {
      setEditSaving(false)
    }
  }

  const openUndo = async () => {
    setShowSale(false)
    setEditing(false)
    const next = !showUndo
    setShowUndo(next)
    if (!next) return
    setSalesLoading(true)
    setSaleMsg(null)
    try {
      setSales(await api.offlineSales(product.id))
    } catch (err) {
      setSaleMsg(err instanceof Error ? err.message : 'Could not load sales')
      setSales([])
    } finally {
      setSalesLoading(false)
    }
  }

  const undoSale = async (sale: OfflineSaleRow) => {
    setUndoingId(sale.id)
    setPendingUndoId(null)
    setSaleMsg(null)
    try {
      const res = await api.undoOfflineSale(product.id, sale.id)
      setSaleMsg(`Sale undone. Stock is ${res.stock_quantity}. Customers can buy it again.`)
      setSales((rows) => rows.filter((row) => row.id !== sale.id))
      onSold()
    } catch (err) {
      setSaleMsg(err instanceof Error ? err.message : 'Could not undo sale')
    } finally {
      setUndoingId(null)
    }
  }

  const putBackInStock = async () => {
    setRestocking(true)
    setSaleMsg(null)
    try {
      await api.updateProduct(product.id, { stock_quantity: 1 })
      setConfirmRestock(false)
      setSaleMsg('Back in stock (1). Customers can buy it again.')
      onSold()
    } catch (err) {
      setSaleMsg(err instanceof Error ? err.message : 'Could not put it back in stock')
    } finally {
      setRestocking(false)
    }
  }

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
      <div className="flex items-start gap-3">
        <img src={product.image_url || productImageUrl(null, product.category)} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
        <ProductDetails product={product} />
      </div>

      {editing && editForm && (
        <form
          noValidate
          onSubmit={saveEdit}
          className="mt-3 space-y-3 rounded-xl border border-boutique-rose bg-boutique-blush/30 p-3"
        >
          <ProductFields form={editForm} setForm={setEditForm as React.Dispatch<React.SetStateAction<ProductForm>>} />
          <Field label="Photo" hint="Optional. This picture is shown on the shop card.">
            <MobileImageUpload disabled={uploading} previewUrl={product.image_url} onSelect={(file) => onUpload(product.id, file)} />
            {uploading && <p className="mt-1 text-xs text-slate-500">Uploading…</p>}
          </Field>
          {editError && <p className="text-sm font-semibold text-red-700">{editError}</p>}
          <button type="submit" disabled={editSaving} className="min-h-11 rounded-full bg-boutique-maroon px-5 text-sm font-bold text-white disabled:opacity-50">
            {editSaving ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
        <button
          type="button"
          onClick={() => (editing ? setEditing(false) : openEdit())}
          className="min-h-10 rounded-full bg-boutique-maroon px-4 text-sm font-bold text-white"
        >
          {editing ? 'Cancel edit' : 'Edit'}
        </button>
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="min-h-10 rounded-full border border-slate-300 px-4 text-sm font-bold text-slate-700"
        >
          {showMore ? 'Hide more' : 'More'}
        </button>
        {saleMsg && <span className="self-center text-sm text-slate-600">{saleMsg}</span>}
      </div>

      {showMore && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setEditing(false)
              setShowUndo(false)
              setShowSale((v) => !v)
            }}
            disabled={product.stock_quantity < 1}
            className="min-h-10 rounded-full border border-boutique-maroon px-4 text-sm font-medium text-boutique-maroon disabled:opacity-40"
          >
            {showSale ? 'Cancel sale' : 'Record offline sale'}
          </button>
          <button type="button" onClick={openUndo} className="min-h-10 rounded-full border border-boutique-gold px-4 text-sm font-bold text-boutique-maroon">
            {showUndo ? 'Hide sales' : 'Undo offline sale'}
          </button>
          {product.stock_quantity < 1 && (
            <button
              type="button"
              onClick={() => {
                setShowSale(false)
                setEditing(false)
                setConfirmRestock((v) => !v)
              }}
              className="min-h-10 rounded-full bg-boutique-gold px-4 text-sm font-bold text-boutique-maroon"
            >
              {confirmRestock ? 'Cancel restock' : 'Put back in stock'}
            </button>
          )}
          <button
            type="button"
            onClick={removeProduct}
            disabled={removing}
            className="min-h-10 rounded-full border border-red-300 px-4 text-sm font-medium text-red-700 disabled:opacity-50"
          >
            {removing ? 'Removing…' : 'Remove from list'}
          </button>
        </div>
      )}

      {showSale && (
        <div className="mt-3 space-y-3 rounded-xl bg-boutique-blush/40 p-3">
          <Field label="Quantity" hint="How many you sold in the shop.">
            <input type="number" min={1} max={product.stock_quantity} value={qty} onChange={(e) => setQty(e.target.value)} className={fieldClass} />
          </Field>
          <Field label="Sell price" hint="Amount you received for one bag.">
            <input type="number" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} className={fieldClass} />
          </Field>
          <Field label="Payment" hint="How the customer paid.">
            <select value={pay} onChange={(e) => setPay(e.target.value)} className={fieldClass}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </select>
          </Field>
          <button type="button" disabled={selling} onClick={submitSale} className="min-h-11 w-full rounded-full bg-boutique-maroon text-sm font-bold text-white disabled:opacity-50">
            {selling ? 'Saving…' : `Confirm · est. ${formatInr(estProfit)} profit`}
          </button>
        </div>
      )}

      {confirmRestock && (
        <div className="mt-3 rounded-xl bg-boutique-blush/40 p-3 text-sm">
          <p className="font-semibold text-boutique-maroon">Put {product.name} back on sale with stock 1?</p>
          <button
            type="button"
            onClick={putBackInStock}
            disabled={restocking}
            className="mt-2 min-h-10 rounded-full bg-boutique-maroon px-4 text-sm font-bold text-white disabled:opacity-50"
          >
            {restocking ? 'Saving…' : 'Yes, put back in stock'}
          </button>
        </div>
      )}

      {showUndo && (
        <div className="mt-3 space-y-2 rounded-xl bg-boutique-blush/40 p-3">
          {salesLoading && <p className="text-sm text-slate-500">Loading sales…</p>}
          {!salesLoading && sales.length === 0 && (
            <p className="text-sm text-slate-600">
              No offline sale is saved for this bag, so there is nothing to undo.
              {product.stock_quantity < 1 ? ' It is out of stock. Use Put back in stock to sell it again.' : ''}
            </p>
          )}
          {sales.map((sale) => (
            <div key={sale.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
              <p>
                {formatSaleWhen(sale.created_at)} · {sale.quantity} sold · {formatInr(sale.revenue)} · profit {formatInr(sale.profit)}
              </p>
              {pendingUndoId === sale.id ? (
                <button
                  type="button"
                  onClick={() => undoSale(sale)}
                  disabled={undoingId === sale.id}
                  className="min-h-9 rounded-full bg-boutique-maroon px-3 text-xs font-bold text-white disabled:opacity-50"
                >
                  {undoingId === sale.id ? 'Undoing…' : 'Yes, undo this sale'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPendingUndoId(sale.id)}
                  className="min-h-9 rounded-full border border-boutique-maroon px-3 text-xs font-bold text-boutique-maroon"
                >
                  Undo
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

type OfflineSaleRow = {
  id: number
  product_name: string
  quantity: number
  revenue: string
  profit: string
  payment_method: string
  created_at: string
}

function discountValue(value: string) {
  const n = Number(value || 0)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(100, Math.round(n))
}

function formatSaleWhen(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

function ProductDetails({ product }: { product: Product }) {
  const buy = product.purchase_price ? formatInr(product.purchase_price) : '—'
  return (
    <div className="min-w-0 flex-1">
      <p className="font-semibold">{product.name}</p>
      {product.stock_quantity < 1 && <p className="text-sm font-bold text-red-700">Out of stock</p>}
      {product.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{product.description}</p>}
      <p className="text-sm text-slate-500">
        {product.bag_code && <span className="font-mono text-boutique-maroon">{product.bag_code} · </span>}
        {product.category} · Buy {buy} · MRP {formatInr(product.selling_price)}
        {discountPercent(product) > 0 ? ` · ${discountPercent(product)}% off · ${formatInr(saleAmount(product))}` : ''} · Stock {product.stock_quantity}
      </p>
    </div>
  )
}