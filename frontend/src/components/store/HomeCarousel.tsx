import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { HomeBanner } from '../../lib/api'

export function HomeCarousel({ banners, shopName }: { banners: HomeBanner[]; shopName?: string }) {
  const [index, setIndex] = useState(0)
  const count = banners.length

  const touchX = useRef<number | null>(null)

  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count])
  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count])

  useEffect(() => {
    if (count < 2) return
    const timer = window.setInterval(next, 6000)
    return () => window.clearInterval(timer)
  }, [count, next])

  if (!count) {
    return (
      <section className="relative flex h-[320px] items-center justify-center bg-boutique-blush md:h-[420px]">
        <p className="text-boutique-maroon">Welcome to {shopName ?? "Sneha's Bag Boutique"}</p>
      </section>
    )
  }

  const slide = banners[index]

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0]?.clientX ?? null
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current == null || count < 2) return
    const endX = e.changedTouches[0]?.clientX
    if (endX == null) return
    const delta = endX - touchX.current
    if (Math.abs(delta) > 50) {
      if (delta < 0) next()
      else prev()
    }
    touchX.current = null
  }

  return (
    <section
      className="relative overflow-hidden bg-boutique-blush touch-pan-y"
      aria-roledescription="carousel"
      aria-label="Promotions"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <SlideTrack banners={banners} index={index} />
      <div className="absolute inset-0 bg-gradient-to-t from-boutique-maroon/85 via-boutique-maroon/25 to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 right-0 mx-auto max-w-6xl px-4 pb-10 pt-16 text-white pointer-events-none">
        <div className="pointer-events-auto max-w-2xl">
          {slide.badge && (
            <span className="inline-block rounded-full bg-boutique-gold px-3 py-1 text-xs font-bold uppercase tracking-wide text-boutique-maroon">
              {slide.badge}
            </span>
          )}
          <p className="mt-2 text-xs uppercase tracking-widest text-boutique-blush/90">{slide.banner_kind}</p>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl md:text-5xl">{slide.title}</h1>
          {slide.subtitle && <p className="mt-2 text-sm text-boutique-blush md:text-base">{slide.subtitle}</p>}
          {slide.cta_label && slide.link_url && (
            <CtaLink href={slide.link_url} label={slide.cta_label} className="mt-6 inline-block rounded-full bg-boutique-gold px-6 py-3 text-sm font-bold text-boutique-maroon" />
          )}
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            className="absolute left-2 top-1/2 z-10 hidden min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-boutique-maroon shadow sm:flex"
            aria-label="Previous slide"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={next}
            className="absolute right-2 top-1/2 z-10 hidden min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-boutique-maroon shadow sm:flex"
            aria-label="Next slide"
          >
            ›
          </button>
          <SliderDots count={count} index={index} onPick={setIndex} />
        </>
      )}
    </section>
  )
}

function SlideTrack({ banners, index }: { banners: HomeBanner[]; index: number }) {
  return (
    <div className="relative h-[min(52vh,420px)] min-h-[280px] sm:h-[360px] md:h-[420px]">
      {banners.map((b, i) => (
        <img
          key={b.id}
          src={b.image_url}
          alt={b.title}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === index ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
    </div>
  )
}

function SliderDots({ count, index, onPick }: { count: number; index: number; onPick: (i: number) => void }) {
  return (
    <div className="absolute bottom-4 left-0 right-0 z-10 flex justify-center gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Go to slide ${i + 1}`}
          onClick={() => onPick(i)}
          className={`h-2.5 rounded-full transition-all ${i === index ? 'w-8 bg-boutique-gold' : 'w-2.5 bg-white/70'}`}
        />
      ))}
    </div>
  )
}

function CtaLink({ href, label, className }: { href: string; label: string; className: string }) {
  if (href.startsWith('/')) {
    return (
      <Link to={href} className={className}>
        {label}
      </Link>
    )
  }
  return (
    <a href={href} className={className}>
      {label}
    </a>
  )
}