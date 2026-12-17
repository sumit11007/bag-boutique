import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { HomeCarousel } from '../../components/store/HomeCarousel'
import { ProductCard } from '../../components/store/ProductCard'
import { useCart } from '../../context/CartContext'
import { api, type HomeBanner, type Product, type StoreInfo } from '../../lib/api'

export function HomePage() {
  const [info, setInfo] = useState<StoreInfo | null>(null)
  const [banners, setBanners] = useState<HomeBanner[]>([])
  const [featured, setFeatured] = useState<Product[]>([])
  const { add } = useCart()

  useEffect(() => {
    api.storeInfo().then(setInfo)
    api.banners().then(setBanners)
    const p = new URLSearchParams({ sort: 'newest' })
    api.products(p).then((rows) => setFeatured(rows.slice(0, 8)))
  }, [])

  return (
    <main>
      <HomeCarousel banners={banners} shopName={info?.name} />

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-3xl text-boutique-maroon">About Sneha</h2>
        <p className="mt-4 max-w-3xl leading-relaxed text-slate-700">
          Welcome to our boutique. We curate elegant handbags, clutches, potli bags, and sling styles for weddings,
          parties, and everyday charm. Each piece is chosen for quality, comfort, and timeless femininity.
        </p>
        <ContactCards info={info} />
      </section>

      <section className="bg-white py-8 sm:py-12">
        <div className="mx-auto max-w-6xl px-4">
          <SectionHeadline>New arrivals</SectionHeadline>
          <ProductGrid featured={featured} onAdd={add} />
        </div>
      </section>
    </main>
  )
}

function ContactCards({ info }: { info: StoreInfo | null }) {
  return (
    <StatsRow>
      <div className="rounded-2xl border border-boutique-rose bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase text-boutique-gold">Phone</p>
        <p className="mt-1 font-medium">{info?.phone ?? '+91 86172 17871'}</p>
      </div>
      <div className="rounded-2xl border border-boutique-rose bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase text-boutique-gold">Address</p>
        <p className="mt-1 font-medium">
          {info?.address ?? 'Mahestala'}, {info?.city ?? 'Kolkata 700141'}
        </p>
      </div>
      <div className="rounded-2xl border border-boutique-rose bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase text-boutique-gold">Email</p>
        <p className="mt-1 font-medium">{info?.email ?? 'snehapaul995@gmail.com'}</p>
      </div>
    </StatsRow>
  )
}

function StatsRow({ children }: { children: React.ReactNode }) {
  return <div className="mt-8 grid gap-4 md:grid-cols-3">{children}</div>
}

function SectionHeadline({ children }: { children: React.ReactNode }) {
  return (
    <MastSection>
      <h2 className="font-display text-3xl text-boutique-maroon">{children}</h2>
      <Link
        to="/shop"
        className="inline-flex items-center rounded-full bg-boutique-maroon px-4 py-2 text-sm font-bold text-white shadow-sm hover:opacity-90"
      >
        View all
      </Link>
    </MastSection>
  )
}

function MastSection({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 flex items-end justify-between">{children}</div>
}

function ProductGrid({ featured, onAdd }: { featured: Product[]; onAdd: (p: Product, q?: number) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
      {featured.map((p) => (
        <ProductCard key={p.id} product={p} layout="compact" onAdd={() => onAdd(p)} />
      ))}
    </div>
  )
}