import { useRef, useState } from 'react'

type Props = {
  onSelect: (file: File) => void
  disabled?: boolean
  previewUrl?: string | null
}

export function MobileImageUpload({ onSelect, disabled, previewUrl }: Props) {
  const galleryRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const [localPreview, setLocalPreview] = useState<string | null>(null)

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !file.type.startsWith('image/')) return
    setLocalPreview(URL.createObjectURL(file))
    onSelect(file)
  }

  const preview = localPreview ?? previewUrl
  const btn =
    'flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-boutique-maroon/40 bg-white px-4 py-2.5 text-sm font-semibold text-boutique-maroon active:scale-[0.98] disabled:opacity-50'

  return (
    <div className="space-y-3">
      <input ref={galleryRef} type="file" accept="image/*" className="sr-only" disabled={disabled} onChange={pick} />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        disabled={disabled}
        onChange={pick}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" disabled={disabled} className={btn} onClick={() => galleryRef.current?.click()}>
          <span aria-hidden>🖼️</span> Gallery
        </button>
        <button type="button" disabled={disabled} className={btn} onClick={() => cameraRef.current?.click()}>
          <span aria-hidden>📷</span> Camera
        </button>
      </div>
      {preview && <img src={preview} alt="Selected" className="h-32 w-full max-w-xs rounded-xl border object-cover" />}
      <p className="text-xs text-slate-500">Pick a photo from your gallery or use the camera.</p>
    </div>
  )
}