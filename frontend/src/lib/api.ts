const TOKEN_KEY = 'boutique_token'

/** Empty in dev (Vite proxy). Set VITE_API_URL=https://api.yourdomain.com when shop is on Hostinger. */
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export function apiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('/uploads') || url.startsWith('/banners')) return apiUrl(url)
  return url
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, options: RequestInit = {}, auth = true): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  }
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(apiUrl(path), { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : data.detail?.[0]?.msg || 'Request failed'
    throw new Error(detail)
  }
  return data as T
}

export type HomeBanner = {
  id: number
  title: string
  subtitle: string | null
  badge: string | null
  banner_kind: string
  cta_label: string | null
  link_url: string | null
  image_url: string
  sort_order: number
  is_active: boolean
  product_id: number | null
}

export type StoreInfo = {
  name: string
  tagline: string | null
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  instagram: string | null
}

export type Product = {
  id: number
  name: string
  description: string | null
  category: string
  bag_code?: string | null
  selling_price: string
  purchase_price?: string
  discount_percent?: number
  stock_quantity: number
  image_url: string | null
  unit: string
}

export type AiPriceSnapshot = {
  purchase_price: string
  selling_price: string
  stock_quantity: number
  category: string
  bag_code: string
  description?: string | null
  temp_image_token?: string | null
  suggested_name?: string | null
}

export type ProductAiDraft = {
  name: string
  description?: string | null
  category: string
  purchase_price: string
  selling_price: string
  stock_quantity: number
  bag_code: string
  temp_image_token?: string | null
}

export type AdminAnalytics = {
  all_time: {
    revenue: string
    cost: string
    profit: string
    online_orders: number
    offline_sales: number
  }
  today: { revenue: string; profit: string; transactions: number }
  month: { revenue: string; profit: string; transactions: number }
  daily_chart: { date: string; label: string; revenue: number; profit: number }[]
  recent_records: {
    kind: 'online' | 'offline'
    id: number
    ref: string
    label: string
    revenue: string
    profit: string
    created_at: string
  }[]
  top_products: { name: string; quantity: number; revenue: string }[]
}

export type User = {
  id: number
  name: string
  email: string
  role: string
  phone: string | null
  business_id: number | null
  shop_name: string | null
}

export type CheckoutPayload = {
  items: { product_id: number; quantity: number }[]
  customer_name: string
  customer_phone: string
  customer_email?: string
  address_line: string
  city: string
  state: string
  pincode: string
  payment_method: 'cod' | 'online'
  notes?: string
}

export const api = {
  storeInfo: () => request<StoreInfo>('/api/store/info', {}, false),
  banners: () => request<HomeBanner[]>('/api/store/banners', {}, false),
  products: (params: URLSearchParams) =>
    request<Product[]>(`/api/store/products?${params.toString()}`, {}, false),
  product: (id: number) => request<Product>(`/api/store/products/${id}`, {}, false),
  checkout: (body: CheckoutPayload) =>
    request<{
      order_id: number
      order_number: string
      total: string
      payment_status: string
      payment_method: string
      message: string
    }>('/api/store/checkout', { method: 'POST', body: JSON.stringify(body) }, getToken() !== null),
  payOrder: (order_number: string) =>
    request<{ order_number: string; payment_status: string }>('/api/store/pay', {
      method: 'POST',
      body: JSON.stringify({ order_number }),
    }, false),

  login: (email: string, password: string) =>
    request<{ access_token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false),
  registerCustomer: (body: { name: string; email: string; password: string; phone?: string }) =>
    request<{ access_token: string }>('/api/auth/register/customer', {
      method: 'POST',
      body: JSON.stringify(body),
    }, false),
  me: () => request<User>('/api/auth/me'),
  changePassword: (current_password: string, new_password: string) =>
    request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    }),

  adminProducts: () => request<Product[]>('/api/admin/products'),
  createProduct: (body: Record<string, unknown>) =>
    request<Product>('/api/admin/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id: number, body: Record<string, unknown>) =>
    request<Product>(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteProduct: (id: number) =>
    request<{ id: number; removed: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  uploadImage: (id: number, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<Product>(`/api/admin/products/${id}/image`, { method: 'POST', body: fd })
  },
  adminOrders: () =>
    request<
      Array<{
        id: number
        order_number: string
        customer_name: string
        customer_phone: string
        total: string
        status: string
        payment_status: string
        payment_method: string
        cancel_reason: string | null
        cancelled_at: string | null
        created_at: string
      }>
    >('/api/admin/orders'),
  cancelOrder: (id: number, reason: string) =>
    request<{
      id: number
      order_number: string
      status: string
      cancel_reason: string | null
    }>(`/api/admin/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  adminSummary: () => request<{ products: number; orders: number; banners: number; shop: string }>('/api/admin/summary'),
  adminAnalytics: () => request<AdminAnalytics>('/api/admin/analytics'),
  aiStatus: () =>
    request<{ openai_configured: boolean; image_enhance_enabled: boolean }>('/api/admin/ai-assistant/status'),
  aiPrepare: (
    message: string,
    image?: File | null,
    reuseTempImageToken?: string | null,
    priceSnapshot?: AiPriceSnapshot | null,
  ) => {
    const fd = new FormData()
    fd.append('message', message)
    if (image) fd.append('image', image)
    else if (reuseTempImageToken) fd.append('reuse_temp_image_token', reuseTempImageToken)
    if (priceSnapshot) fd.append('price_snapshot_json', JSON.stringify(priceSnapshot))
    return request<{
      message: string
      awaiting_confirmation: boolean
      draft: ProductAiDraft | null
      temp_image_token?: string | null
      image_enhanced?: boolean
      suggested_name?: string | null
      price_snapshot?: AiPriceSnapshot | null
    }>('/api/admin/ai-assistant/prepare', { method: 'POST', body: fd })
  },
  aiPreviewImage: async (token: string): Promise<string> => {
    const headers: Record<string, string> = {}
    const tokenAuth = getToken()
    if (tokenAuth) headers.Authorization = `Bearer ${tokenAuth}`
    const res = await fetch(apiUrl(`/api/admin/ai-assistant/preview/${token}`), { headers })
    if (!res.ok) throw new Error('Could not load enhanced preview')
    const blob = await res.blob()
    return URL.createObjectURL(blob)
  },
  aiConfirm: (draft: ProductAiDraft) =>
    request<Product>('/api/admin/ai-assistant/confirm', {
      method: 'POST',
      body: JSON.stringify({ draft }),
    }),
  aiCancel: (temp_image_token: string) => {
    const fd = new FormData()
    fd.append('temp_image_token', temp_image_token)
    return request<{ ok: boolean }>('/api/admin/ai-assistant/cancel', { method: 'POST', body: fd })
  },
  recordOfflineSale: (
    productId: number,
    body: { quantity: number; selling_price?: number; payment_method?: string; note?: string },
  ) =>
    request<{
      id: number
      product_name: string
      quantity: number
      revenue: string
      profit: string
    }>(`/api/admin/products/${productId}/offline-sale`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  offlineSales: (productId: number) =>
    request<
      Array<{
        id: number
        product_name: string
        quantity: number
        revenue: string
        profit: string
        payment_method: string
        created_at: string
      }>
    >(`/api/admin/products/${productId}/offline-sales`),
  undoOfflineSale: (productId: number, saleId: number) =>
    request<{ id: number; restored_quantity: number; stock_quantity: number }>(
      `/api/admin/products/${productId}/offline-sales/${saleId}/undo`,
      { method: 'POST' },
    ),

  adminBanners: () => request<HomeBanner[]>('/api/admin/banners'),
  createBanner: (body: Record<string, unknown>) =>
    request<HomeBanner>('/api/admin/banners', { method: 'POST', body: JSON.stringify(body) }),
  updateBanner: (id: number, body: Record<string, unknown>) =>
    request<HomeBanner>(`/api/admin/banners/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteBanner: (id: number) => request<{ deleted: number }>(`/api/admin/banners/${id}`, { method: 'DELETE' }),
  uploadBannerImage: (id: number, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<HomeBanner>(`/api/admin/banners/${id}/image`, { method: 'POST', body: fd })
  },
  updateOrderStatus: (id: number, status: string) =>
    request<{ id: number; status: string }>(`/api/admin/orders/${id}/status?status_value=${status}`, {
      method: 'PATCH',
    }),

  listAdmins: () => request<User[]>('/api/super/admins'),
  createAdmin: (body: Record<string, unknown>) =>
    request<User>('/api/super/admins', { method: 'POST', body: JSON.stringify(body) }),
  toggleAdmin: (id: number, active: boolean) =>
    request<{ id: number; is_active: boolean }>(`/api/super/admins/${id}/active?active=${active}`, {
      method: 'PATCH',
    }),
}

export function formatInr(value: string | number) {
  const n = typeof value === 'string' ? parseFloat(value) : value
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

export function discountPercent(product: { discount_percent?: number | null }) {
  const n = Number(product.discount_percent ?? 0)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.min(100, Math.round(n))
}

export function saleAmount(product: { selling_price: string; discount_percent?: number | null }) {
  const mrp = parseFloat(product.selling_price) || 0
  const off = discountPercent(product)
  if (off <= 0) return mrp
  return Math.round((mrp * (100 - off)) / 100)
}

export function productImageUrl(url: string | null, _category: string) {
  if (url) return resolveMediaUrl(url) ?? url
  return apiUrl('/banners/placeholder-handbag.svg')
}

export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'handbag', label: 'Handbags' },
  { id: 'clutch', label: 'Clutches' },
  { id: 'potli', label: 'Potli Bags' },
  { id: 'sling', label: 'Sling Bags' },
]