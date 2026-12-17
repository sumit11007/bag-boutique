import { Link, NavLink, Outlet } from 'react-router-dom'
import { MobileStoreNav } from './MobileStoreNav'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'

export function StoreLayout() {
  const { count } = useCart()
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-boutique-rose/60 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="font-display text-xl font-semibold text-boutique-maroon sm:text-2xl">
            Sneha&apos;s <span className="text-boutique-gold">Bag Boutique</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <NavLink to="/" className={navClass} end>
              Home
            </NavLink>
            <NavLink to="/shop" className={navClass}>
              Shop
            </NavLink>
            <NavLink to="/cart" className={navClass}>
              Cart {count > 0 && <span className="ml-1 rounded-full bg-boutique-maroon px-2 py-0.5 text-xs text-white">{count}</span>}
            </NavLink>
            {user?.role === 'customer' ? (
              <button type="button" onClick={logout} className="text-boutique-maroon">
                Hi, {user.name.split(' ')[0]}
              </button>
            ) : (
              <NavLink to="/account/login" className={navClass}>
                Sign in
              </NavLink>
            )}
          </nav>
          <Link to="/cart" className="md:hidden rounded-full bg-boutique-maroon px-3 py-1 text-sm text-white">
            Cart ({count})
          </Link>
        </div>
      </header>
      <Outlet />
      <MobileStoreNav cartCount={count} />
      <footer className="mt-16 border-t border-boutique-rose/50 bg-boutique-maroon text-boutique-cream md:mb-0">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
          <FooterBlock title="Sneha's Bag Boutique" text="Handbags, clutches, potli bags and more for every occasion." />
          <FooterBlock title="Visit us" text="Mahestala, Kolkata 700141" />
          <div>
            <p className="font-semibold text-boutique-gold">Contact</p>
            <p className="mt-2 text-sm text-boutique-blush">+91 86172 17871</p>
            <p className="text-sm text-boutique-blush">snehapaul995@gmail.com</p>
            <p className="mt-2 text-sm text-boutique-blush">Every order is confirmed on WhatsApp before delivery.</p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 text-sm text-boutique-blush sm:flex-row sm:items-center sm:justify-between">
            <p>© Sneha 2026. All rights reserved.</p>
            <nav className="flex flex-wrap gap-x-4 gap-y-2">
              <Link to="/terms" className="hover:text-white">
                Terms
              </Link>
              <Link to="/privacy" className="hover:text-white">
                Privacy
              </Link>
              <Link to="/shipping-returns" className="hover:text-white">
                Shipping & returns
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  )
}

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'text-boutique-maroon' : 'text-slate-600 hover:text-boutique-maroon'
}

function FooterBlock({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="font-semibold text-boutique-gold">{title}</p>
      <p className="mt-2 text-sm text-boutique-blush">{text}</p>
    </div>
  )
}