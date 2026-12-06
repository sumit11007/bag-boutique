import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MobileImageUpload } from '../../components/ui/MobileImageUpload'
import { api, formatInr, type AiPriceSnapshot, type ProductAiDraft } from '../../lib/api'

type ChatMsg = { role: 'user' | 'assistant'; text: string; imagePreview?: string }

export function AdminAssistantPage() {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: "Hi! Upload a photo, then send prices and the bag name (e.g. name Rose Potli buy 800 sell 1500 stock 2). I'll ask you to confirm the name before adding.",
    },
  ])
  const [text, setText] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [draft, setDraft] = useState<ProductAiDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [serverImageToken, setServerImageToken] = useState<string | null>(null)
  const [openaiOk, setOpenaiOk] = useState<boolean | null>(null)
  const [priceSnapshot, setPriceSnapshot] = useState<AiPriceSnapshot | null>(null)
  const [suggestedName, setSuggestedName] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api.aiStatus().then((s) => setOpenaiOk(s.openai_configured)).catch(() => setOpenaiOk(false))
  }, [])

  const clearLocalPhoto = () => {
    setImageFile(null)
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImagePreview(null)
  }

  const clearServerPhoto = async (token: string | null | undefined) => {
    if (!token) return
    await api.aiCancel(token).catch(() => {})
    setServerImageToken(null)
    if (draft) setDraft({ ...draft, temp_image_token: null })
  }

  const removePhoto = async () => {
    await clearServerPhoto(serverImageToken || draft?.temp_image_token)
    clearLocalPhoto()
  }

  const onImage = (file: File) => {
    clearLocalPhoto()
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
    setServerImageToken(null)
  }

  const scrollDown = () => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const send = async (e: FormEvent) => {
    e.preventDefault()
    const line = text.trim()
    if (!line && !imageFile && !serverImageToken && !priceSnapshot) return
    setBusy(true)
    setDraft(null)
    const userText = line || '(photo only)'
    setMessages((m) => [...m, { role: 'user', text: userText, imagePreview: imagePreview ?? undefined }])
    setText('')
    scrollDown()
    try {
      const res = await api.aiPrepare(
        line,
        imageFile ?? null,
        imageFile ? null : serverImageToken,
        line ? priceSnapshot : null,
      )
      let assistantPreview: string | undefined
      if (res.temp_image_token) {
        try {
          assistantPreview = await api.aiPreviewImage(res.temp_image_token)
        } catch {
          assistantPreview = undefined
        }
      }
      setMessages((m) => [...m, { role: 'assistant', text: res.message, imagePreview: assistantPreview }])
      if (res.temp_image_token) setServerImageToken(res.temp_image_token)
      clearLocalPhoto()
      if (res.price_snapshot) setPriceSnapshot(res.price_snapshot)
      else setPriceSnapshot(null)
      setSuggestedName(res.suggested_name ?? res.price_snapshot?.suggested_name ?? null)
      if (res.draft) setDraft(res.draft)
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', text: err instanceof Error ? err.message : 'Something went wrong.' },
      ])
    } finally {
      setBusy(false)
      scrollDown()
    }
  }

  const confirmAdd = async () => {
    if (!draft || draft.name.trim().length < 2) {
      window.alert('Please enter a bag name (at least 2 characters).')
      return
    }
    setConfirming(true)
    try {
      const created = await api.aiConfirm({ ...draft, name: draft.name.trim() })
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          text: `Added ${created.name} with code ${created.bag_code ?? '—'}. See it in Products.`,
        },
      ])
      setDraft(null)
      setPriceSnapshot(null)
      setServerImageToken(null)
      clearLocalPhoto()
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', text: err instanceof Error ? err.message : 'Could not add product.' },
      ])
    } finally {
      setConfirming(false)
      scrollDown()
    }
  }

  const decline = async () => {
    await clearServerPhoto(draft?.temp_image_token || serverImageToken)
    clearLocalPhoto()
    setDraft(null)
    setPriceSnapshot(null)
    setMessages((m) => [...m, { role: 'assistant', text: 'Okay, I did not add that product. Send another when ready.' }])
    scrollDown()
  }

  return (
    <div className="flex h-[calc(100dvh-8rem)] flex-col md:h-[calc(100dvh-6rem)]">
      <div>
        <h1 className="font-display text-2xl text-boutique-maroon sm:text-3xl">Add bag (AI chat)</h1>
        <p className="mt-1 text-sm text-slate-500">
          Step 1: photo · Step 2: <strong>name</strong> + buy + sell + stock · Step 3: Send · Step 4: check bag name · Step 5:{' '}
          <strong>Yes, add product</strong>.{' '}
          <Link to="/admin/products" className="text-boutique-maroon underline">
            Products list
          </Link>
        </p>
        {openaiOk === false && (
          <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            OpenAI key not loaded — save your real key in project <code className="text-xs">.env</code>, not{' '}
            <code className="text-xs">sk-your-openai-key-here</code>, then restart the API. Without it, photos won&apos;t get a new
            background and names stay basic.
          </p>
        )}
      </div>

      <div className="mt-4 flex-1 space-y-3 overflow-y-auto rounded-2xl border bg-white p-3">
        {messages.map((msg, i) => (
          <ChatBubble key={i} msg={msg} />
        ))}
        {draft && (
          <DraftCard
            draft={draft}
            confirming={confirming}
            suggestedName={suggestedName}
            onDraftChange={setDraft}
            onYes={confirmAdd}
            onNo={decline}
            onRemovePhoto={removePhoto}
          />
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="mt-3 space-y-2 rounded-2xl border bg-white p-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder="e.g. name Rose Potli buy 750 sell 1599 stock 1"
          className="w-full rounded-xl border px-3 py-2 text-sm"
        />
        <MobileImageUpload disabled={busy} onSelect={onImage} />
        {imagePreview && (
          <div className="flex flex-wrap items-center gap-2">
            <img src={imagePreview} alt="" className="h-24 w-24 rounded-lg object-cover" />
            <button
              type="button"
              onClick={() => void removePhoto()}
              className="min-h-9 rounded-full border border-red-300 px-3 text-xs font-semibold text-red-700"
            >
              Remove photo
            </button>
          </div>
        )}
        {!imagePreview && serverImageToken && (
          <div className="flex flex-wrap items-center gap-2">
            <PendingServerPreview token={serverImageToken} />
            <button
              type="button"
              onClick={() => void removePhoto()}
              className="min-h-9 rounded-full border border-red-300 px-3 text-xs font-semibold text-red-700"
            >
              Remove photo
            </button>
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 w-full rounded-full bg-boutique-maroon text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'Thinking…' : 'Send'}
        </button>
      </form>
    </div>
  )
}

function ChatBubble({ msg }: { msg: ChatMsg }) {
  const mine = msg.role === 'user'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
          mine ? 'bg-boutique-maroon text-white' : 'bg-boutique-blush text-boutique-maroon'
        }`}
      >
        <p className="whitespace-pre-wrap">{msg.text}</p>
        {msg.imagePreview && (
          <img src={msg.imagePreview} alt="" className="mt-2 h-28 rounded-lg object-cover" />
        )}
      </div>
    </div>
  )
}

function DraftPreview({ token }: { token: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    api.aiPreviewImage(token).then((u) => {
      if (cancelled) {
        URL.revokeObjectURL(u)
        return
      }
      objectUrl = u
      setUrl(u)
    })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [token])
  if (!url) return <p className="text-xs text-slate-500">Loading enhanced photo…</p>
  return <img src={url} alt="Enhanced product" className="mb-2 h-36 w-full rounded-xl object-cover" />
}

function PendingServerPreview({ token }: { token: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    api.aiPreviewImage(token).then((u) => {
      if (cancelled) {
        URL.revokeObjectURL(u)
        return
      }
      objectUrl = u
      setUrl(u)
    })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [token])
  if (!url) return <p className="text-xs text-slate-500">Photo on server…</p>
  return <img src={url} alt="" className="h-24 w-24 rounded-lg object-cover" />
}

function DraftCard({
  draft,
  confirming,
  suggestedName,
  onDraftChange,
  onYes,
  onNo,
  onRemovePhoto,
}: {
  draft: ProductAiDraft
  confirming: boolean
  suggestedName: string | null
  onDraftChange: (d: ProductAiDraft) => void
  onYes: () => void
  onNo: () => void
  onRemovePhoto: () => void
}) {
  return (
    <div className="rounded-2xl border-2 border-boutique-gold bg-boutique-blush/50 p-4">
      <p className="text-sm font-semibold text-boutique-maroon">Ready to add?</p>
      <label className="mt-3 block text-xs font-semibold text-boutique-maroon">
        Bag name <span className="font-normal text-slate-500">(required)</span>
        <input
          type="text"
          value={draft.name}
          onChange={(e) => onDraftChange({ ...draft, name: e.target.value })}
          placeholder={suggestedName ?? 'e.g. Royal Wedding Potli'}
          className="mt-1 w-full min-h-10 rounded-lg border px-3 text-sm font-normal"
        />
      </label>
      {suggestedName && (
        <button
          type="button"
          className="mt-1 text-xs text-boutique-maroon underline"
          onClick={() => onDraftChange({ ...draft, name: suggestedName })}
        >
          Use AI idea: {suggestedName}
        </button>
      )}
      {draft.temp_image_token && (
        <div className="mb-2">
          <DraftPreview token={draft.temp_image_token} />
          <button
            type="button"
            onClick={() => void onRemovePhoto()}
            disabled={confirming}
            className="mt-1 min-h-9 rounded-full border border-red-300 px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
          >
            Remove photo
          </button>
        </div>
      )}
      <ul className="mt-2 space-y-1 text-sm">
        <li>Bag code: {draft.bag_code}</li>
        <li>
          Buy {formatInr(draft.purchase_price)} · Sell {formatInr(draft.selling_price)} · Stock {draft.stock_quantity}
        </li>
        <li className="capitalize">Category: {draft.category}</li>
        {draft.description && <li className="text-slate-600">{draft.description}</li>}
      </ul>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={confirming || draft.name.trim().length < 2}
          onClick={onYes}
          className="min-h-10 flex-1 rounded-full bg-boutique-maroon text-sm font-semibold text-white disabled:opacity-50"
        >
          {confirming ? 'Adding…' : 'Yes, add product'}
        </button>
        <button
          type="button"
          disabled={confirming}
          onClick={onNo}
          className="min-h-10 flex-1 rounded-full border border-boutique-maroon text-sm font-semibold text-boutique-maroon"
        >
          No
        </button>
      </div>
    </div>
  )
}