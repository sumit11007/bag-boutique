import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const adminLinks = [
  { to: '/admin', label: 'Home', end: true },
  { to: '/admin/assistant', label: 'AI add', end: false },
  { to: '/admin/products', label: 'Products', end: false },
  { to: '/admin/banners', label: 'Banners', end: false },
  { to: '/admin/orders', label: 'Orders', end: false },
  { to: '/admin/settings', label: 'Settings', end: false },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `block min-h-11 rounded-lg px-3 py-2.5 ${isActive ? 'bg-boutique-maroon text-white' : 'hover:bg-boutique-blush'}`
}

function mobileNavClass({ isActive }: { isActive: boolean }) {
  return `flex min-h-11 flex-1 flex-col items-center justify-center text-[10px] font-semibold ${
    isActive ? 'text-boutique-maroon' : 'text-slate-600'
  }`
}

export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user || user.role !== 'admin') {
    return null
  }

  const signOut = () => {
    logout()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-screen bg-boutique-cream pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-6">
      <header className="border-b bg-white">
        <AdminHeader shop={user.shop_name} onLogout={signOut} />
      </header>
      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6 max-md:flex-col">
        <nav className="hidden w-48 shrink-0 space-y-2 text-sm md:block">
          {adminLinks.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <section className="min-w-0 flex-1">
          <Outlet />
        </section>
      </div>
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t bg-white/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <AdminBottomNav />
      </nav>
    </div>
  )
}

function AdminHeader({ shop, onLogout }: { shop: string | null | undefined; onLogout: () => void }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
      <p className="font-display text-lg text-boutique-maroon sm:text-xl">Admin · {shop}</p>
      <Link to="/" className="flex min-h-11 items-center px-2 text-sm">
        View store
      </Link>
      <button type="button" onClick={onLogout} className="min-h-11 px-2 py-2 text-sm">
        Logout
      </button>
    </div>
  )
}

function AdminBottomNav() {
  return (
    <div className="flex px-1">
      {adminLinks.map((l) => (
        <NavLink key={l.to} to={l.to} end={l.end} className={mobileNavClass}>
          {l.label}
        </NavLink>
      ))}
    </div>
  )
}