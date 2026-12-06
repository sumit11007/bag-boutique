import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop', end: false },
  { to: '/cart', label: 'Cart', end: false },
  { to: '/account/login', label: 'Account', end: false },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
    isActive ? 'text-boutique-maroon' : 'text-slate-600'
  }`
}

export function MobileStoreNav({ cartCount }: { cartCount: number }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-boutique-rose/60 bg-white/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <div className="flex px-1">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
            <span>{l.label === 'Cart' && cartCount > 0 ? `Cart · ${cartCount}` : l.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}