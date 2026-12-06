import { buildIcon, Icon, loadIcon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { useOutsideClick } from '../hooks/useOutsideClick'
import { CloseIcon, SearchIcon } from './CanvasIcons'
import { buildIconDataUrl } from '../utils/iconSvg'

const DEFAULT_ICONS = [
  'lucide:star',
  'lucide:heart',
  'lucide:home',
  'lucide:user',
  'lucide:settings',
  'lucide:check',
  'lucide:search',
  'lucide:bell',
  'lucide:calendar',
  'lucide:mail',
  'lucide:folder',
  'lucide:file-text',
  'lucide:camera',
  'lucide:cloud',
  'lucide:sun',
  'lucide:moon',
  'lucide:zap',
  'lucide:lock',
  'lucide:globe',
  'lucide:map-pin',
  'lucide:rocket',
  'lucide:sparkles',
  'lucide:smile',
  'lucide:thumbs-up',
]

export function IconPicker({ isOpen, strokeColor = '#ab1234', onClose, onSelectIcon }) {
  const [query, setQuery] = useState('')
  const [icons, setIcons] = useState(DEFAULT_ICONS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [inserting, setInserting] = useState(null)

  const panelRef = useRef(null)
  const inputRef = useRef(null)

  useOutsideClick(panelRef, isOpen, onClose)

  useEffect(() => {
    if (!isOpen) return
    inputRef.current?.focus()
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) return
    const trimmed = query.trim()
    if (!trimmed) {
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(
          `https://api.iconify.design/search?query=${encodeURIComponent(trimmed)}&limit=48`,
          { signal: controller.signal },
        )
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        setIcons(Array.isArray(data.icons) ? data.icons : [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Could not load icons. Check your network connection.')
          setIcons([])
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }, 280)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [isOpen, query])

  if (!isOpen) return null

  const displayedIcons = query.trim() ? icons : DEFAULT_ICONS

  const handlePick = async (iconName) => {
    if (inserting) return
    setInserting(iconName)
    try {
      const iconData = await loadIcon(iconName)
      const built = buildIcon(iconData, { height: 96 })
      const width = Number(built.attributes.width) || 96
      const height = Number(built.attributes.height) || 96
      const iconViewBox = built.attributes.viewBox || `0 0 ${width} ${height}`
      const iconBody = built.body
      const src = buildIconDataUrl({
        iconBody,
        iconViewBox,
        width,
        height,
        strokeColor,
      })
      onSelectIcon({ src, width, height, iconBody, iconViewBox })
      onClose()
    } catch {
      setError('Failed to insert icon.')
    } finally {
      setInserting(null)
    }
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Insert Iconify icon"
      className="fixed inset-x-3 bottom-[70px] sm:bottom-auto sm:top-20 sm:left-1/2 sm:-translate-x-1/2 z-50 sm:w-[340px] bg-white rounded-xl border border-black/8 shadow-[0_8px_28px_rgba(0,0,0,0.12)] p-3 text-[#1b1b1f]"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-sm font-medium">Icons</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close icon picker"
          className="w-6 h-6 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#f3f3f8] hover:text-[#1b1b1f] transition-colors cursor-pointer"
        >
          <CloseIcon size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-2 h-9 px-2.5 rounded-lg border border-black/10 bg-[#fafafc] mb-2.5 focus-within:border-[#5b57d1]">
        <SearchIcon size={14} className="text-[#868e96] shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            const val = e.target.value
            setQuery(val)
            if (!val.trim()) {
              setError(null)
              setLoading(false)
            }
          }}
          placeholder="Search icons (e.g. arrow, user, cloud)..."
          aria-label="Search icons"
          className="w-full bg-transparent text-sm text-[#1b1b1f] placeholder:text-[#868e96] outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setError(null)
              setLoading(false)
              inputRef.current?.focus()
            }}
            aria-label="Clear search"
            className="text-[#868e96] hover:text-[#1b1b1f] cursor-pointer"
          >
            <CloseIcon size={12} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="max-h-56 overflow-y-auto pr-0.5">
        {loading ? (
          <p className="py-8 text-center text-sm text-[#6b7280]">
            Searching icons...
          </p>
        ) : error ? (
          <p className="py-8 text-center text-sm text-[#e03131]">{error}</p>
        ) : displayedIcons.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6b7280]">
            No icons found for &ldquo;{query.trim()}&rdquo;
          </p>
        ) : (
          <div className="grid grid-cols-6 gap-1.5">
            {displayedIcons.map((iconName) => (
              <button
                key={iconName}
                type="button"
                title={iconName}
                aria-label={`Insert icon ${iconName}`}
                disabled={inserting === iconName}
                onClick={() => handlePick(iconName)}
                className="h-10 rounded-lg flex items-center justify-center text-[#1b1b1f] hover:bg-[#e0dfff] hover:text-[#030064] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Icon icon={iconName} width={22} height={22} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
