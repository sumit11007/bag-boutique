import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function RoleGate({ role, children }: { role: string | string[]; children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const roles = Array.isArray(role) ? role : [role]

  if (loading) {
    return <p className="p-8 text-center text-slate-500">Loading…</p>
  }
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/admin/login" replace />
  }
  return <>{children}</>
}