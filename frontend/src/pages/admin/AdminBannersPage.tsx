import { useEffect, useState, type FormEvent } from 'react'
import { MobileImageUpload } from '../../components/ui/MobileImageUpload'
import { api, type HomeBanner } from '../../lib/api'

const KINDS = ['offer', 'product', 'ad'] as const

export function AdminBannersPage() {
  const [banners, setBanners] = useState<HomeBanner[]>([])
  const [showForm, setShowForm] = useState(false)
  const [uploadingId, setUploadingId] = useState<number | 'new' | null>(null)
  const [newImageFile, setNewImageFile] = useState<File | null>(null)
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    badge: '',
    banner_kind: 'offer' as (typeof KINDS)[number],
    cta_label: 'Shop now',
    link_url: '/shop',
    image_url: '/banners/placeholder-handbag.svg',
    sort_order: '0',
  })

  const load = () => api.adminBanners().then(setBanners)

  useEffect(() => {
    load()
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setUploadingId('new')
    try {
      const created = await api.createBanner({
        title: form.title,
        subtitle: form.subtitle || null,
        badge: form.badge || null,
        banner_kind: form.banner_kind,
        cta_label: form.cta_label || null,
        link_url: form.link_url || null,
        image_url: form.image_url,
        sort_order: Number(form.sort_order),
        is_active: true,
      })
      if (newImageFile) {
        await api.uploadBannerImage(created.id, newImageFile)
      }
      setShowForm(false)
      setNewImageFile(null)
      setForm({
        title: '',
        subtitle: '',
        badge: '',
        banner_kind: 'offer',
        cta_label: 'Shop now',
        link_url: '/shop',
        image_url: '/banners/placeholder-handbag.svg',
        sort_order: String(banners.length + 1),
      })
      await load()
    } finally {
      setUploadingId(null)
    }
  }

  const toggleActive = async (b: HomeBanner) => {
    await api.updateBanner(b.id, { is_active: !b.is_active })
    load()
  }

  const remove = async (id: number) => {
    if (!confirm('Delete this banner?')) return
    await api.deleteBanner(id)
    load()
  }

  const upload = async (id: number, file: File) => {
    setUploadingId(id)
    try {
      await api.uploadBannerImage(id, file)
      await load()
    } finally {
      setUploadingId(null)
    }
  }

  return (
    <div>
      <PageHead showForm={showForm} onToggle={() => setShowForm((v) => !v)} />

      {showForm && (
        <form onSubmit={save} className="mt-4 space-y-3 rounded-2xl border bg-white p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <input required placeholder="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2 md:col-span-2" />
            <textarea placeholder="Subtitle" value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2 md:col-span-2" rows={2} />
            <input placeholder="Badge (e.g. 20% OFF)" value={form.badge} onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2" />
            <select value={form.banner_kind} onChange={(e) => setForm((f) => ({ ...f, banner_kind: e.target.value as (typeof KINDS)[number] }))} className="min-h-11 rounded-xl border px-3 py-2">
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input placeholder="Button label" value={form.cta_label} onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2" />
            <input placeholder="Link (/shop or /shop/1)" value={form.link_url} onChange={(e) => setForm((f) => ({ ...f, link_url: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2" />
            <input type="number" placeholder="Sort order" value={form.sort_order} onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))} className="min-h-11 rounded-xl border px-3 py-2" />
          </div>
          <div className="rounded-xl border border-dashed border-boutique-rose bg-boutique-blush/40 p-3">
            <p className="mb-2 text-sm font-semibold text-boutique-maroon">Banner image</p>
            <MobileImageUpload disabled={uploadingId === 'new'} onSelect={setNewImageFile} />
          </div>
          <button
            type="submit"
            disabled={uploadingId === 'new'}
            className="min-h-11 w-full rounded-full bg-boutique-gold py-2 font-bold text-boutique-maroon disabled:opacity-50"
          >
            {uploadingId === 'new' ? 'Saving…' : 'Save banner'}
          </button>
        </form>
      )}

      <ul className="mt-6 space-y-4">
        {banners.map((b) => (
          <li key={b.id} className="flex flex-col gap-4 rounded-2xl border bg-white p-4 sm:flex-row">
            <img src={b.image_url} alt="" className="h-36 w-full rounded-xl object-cover sm:h-24 sm:w-40" />
            <BannerMeta banner={b} />
            <div className="flex w-full flex-col gap-2 sm:w-auto">
              <MobileImageUpload
                disabled={uploadingId === b.id}
                previewUrl={b.image_url}
                onSelect={(file) => upload(b.id, file)}
              />
              {uploadingId === b.id && <p className="text-xs text-slate-500">Uploading…</p>}
              <BannerActions banner={b} onToggle={() => toggleActive(b)} onRemove={() => remove(b.id)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PageHead({ showForm, onToggle }: { showForm: boolean; onToggle: () => void }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-display text-2xl text-boutique-maroon sm:text-3xl">Home banners</h1>
        <p className="text-sm text-slate-600">Upload from gallery or camera on your phone.</p>
      </div>
      <button type="button" onClick={onToggle} className="min-h-11 rounded-full bg-boutique-maroon px-5 text-sm text-white">
        {showForm ? 'Cancel' : 'Add banner'}
      </button>
    </div>
  )
}

function BannerMeta({ banner: b }: { banner: HomeBanner }) {
  return (
    <FeatureBlock>
      <p className="font-semibold">
        {b.title} {!b.is_active && <span className="text-xs text-red-600">(hidden)</span>}
      </p>
      <p className="text-xs text-slate-500">
        {b.banner_kind} · order {b.sort_order} · {b.badge ?? 'no badge'}
      </p>
      <p className="mt-1 text-sm text-slate-600">{b.subtitle}</p>
      <p className="text-xs text-boutique-gold">{b.link_url}</p>
    </FeatureBlock>
  )
}

function FeatureBlock({ children }: { children: React.ReactNode }) {
  return <div className="min-w-0 flex-1">{children}</div>
}

function BannerActions({ banner: b, onToggle, onRemove }: { banner: HomeBanner; onToggle: () => void; onRemove: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={onToggle} className="min-h-11 flex-1 rounded-full bg-boutique-blush px-3 text-xs sm:flex-none">
        {b.is_active ? 'Hide' : 'Show'}
      </button>
      <button type="button" onClick={onRemove} className="min-h-11 flex-1 rounded-full border border-red-200 px-3 text-xs text-red-600 sm:flex-none">
        Delete
      </button>
    </div>
  )
}