import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function LegalDocument({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-sm text-boutique-maroon">
        <Link to="/" className="hover:underline">
          Home
        </Link>
      </p>
      <h1 className="mt-3 font-display text-3xl text-boutique-maroon sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">Sneha&apos;s Bag Boutique · Last updated 17 December 2026</p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">{children}</div>
    </main>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-xl text-boutique-maroon">{title}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  )
}
