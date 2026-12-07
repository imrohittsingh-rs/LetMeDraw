import { useRef } from 'react'
import { SHAPES_BY_ID, SHAPES_CATALOG } from '../constants/shapesCatalog'
import { useOutsideClick } from '../hooks/useOutsideClick'
import { CloseIcon } from './CanvasIcons'

export function ShapeGlyph({ shapeId, active = false, size = 18, className }) {
  const shape = SHAPES_BY_ID[shapeId]
  const isDense = (shape?.vertices?.length || 0) >= 32
  const commonProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: active ? 'currentColor' : 'none',
    stroke: 'currentColor',
    strokeWidth: isDense ? 1.35 : 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': 'true',
  }

  if (!shape || shape.kind === 'rect') {
    return (
      <svg {...commonProps}>
        <rect x="4" y="4" width="16" height="16" rx="0.5" />
      </svg>
    )
  }

  if (shape.kind === 'rounded-rect') {
    return (
      <svg {...commonProps}>
        <rect x="4" y="4" width="16" height="16" rx="4" />
      </svg>
    )
  }

  if (shape.kind === 'ellipse') {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="8.5" />
      </svg>
    )
  }

  if (shape.kind === 'pill') {
    return (
      <svg {...commonProps}>
        <rect x="3" y="6.5" width="18" height="11" rx="5.5" />
      </svg>
    )
  }

  if (shape.kind === 'heart') {
    return (
      <svg {...commonProps}>
        <path d="M12 7.68 C12 3.36 21 3.36 21 9.12 C21 14.16 15.24 17.76 12 21 C8.76 17.76 3 14.16 3 9.12 C3 3.36 12 3.36 12 7.68 Z" />
      </svg>
    )
  }

  if (shape.kind === 'cloud') {
    return (
      <svg {...commonProps}>
        <path d="M6.96 19.56 C3.36 19.56 3 13.44 5.88 12 C5.52 7.68 9.48 5.52 12.36 6.96 C14.52 4.44 18.84 6.24 18.48 10.92 C21.36 12 21 19.56 17.04 19.56 Z" />
      </svg>
    )
  }

  if (shape.kind === 'speech-oval') {
    return (
      <svg {...commonProps}>
        <path d="M12 3 C17.4 3 21 5.88 21 9.84 C21 13.8 17.04 16.68 12 16.68 C10.92 16.68 10.02 16.5 9.48 16.32 L5.88 21 L7.14 15.78 C4.44 14.52 3 12.36 3 9.84 C3 5.88 6.6 3 12 3 Z" />
      </svg>
    )
  }

  if (shape.kind === 'arch-down') {
    return (
      <svg {...commonProps}>
        <path d="M4.5 3.5 H19.5 V13.4 C19.5 18.98 15.54 21.5 12 21.5 C8.46 21.5 4.5 18.98 4.5 13.4 Z" />
      </svg>
    )
  }

  if (shape.kind === 'arch-up') {
    return (
      <svg {...commonProps}>
        <path d="M4.5 21.5 V11.6 C4.5 6.02 8.46 3.5 12 3.5 C15.54 3.5 19.5 6.02 19.5 11.6 V21.5 Z" />
      </svg>
    )
  }

  const points = (shape.vertices || [])
    .map(([nx, ny]) => `${(3 + nx * 18).toFixed(2)},${(3 + ny * 18).toFixed(2)}`)
    .join(' ')

  return (
    <svg {...commonProps}>
      <polygon points={points} />
    </svg>
  )
}

export function ShapesMenuIcon({ size = 17, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
      <circle cx="17.25" cy="6.75" r="3.75" />
      <polygon points="6.75,13.5 10.5,20.5 3,20.5" />
      <polygon points="17.25,13 21,17 17.25,21 13.5,17" />
    </svg>
  )
}

export function ShapePicker({ isOpen, activeTool, onSelectShape, onClose }) {
  const panelRef = useRef(null)
  useOutsideClick(panelRef, isOpen, onClose)

  if (!isOpen) return null

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="All shapes"
      className="fixed bottom-[108px] min-[410px]:bottom-[68px] sm:bottom-auto sm:top-[68px] left-1/2 -translate-x-1/2 z-50 max-w-[min(540px,calc(100vw-24px))] flex items-center gap-1 bg-white rounded-xl border border-black/8 shadow-[0_6px_24px_rgba(0,0,0,0.12)] px-1.5 py-1 text-[#1b1b1f]"
    >
      <div
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.currentTarget.scrollLeft += e.deltaY
          }
        }}
        className="flex items-center gap-0.5 overflow-x-auto panel-scroll py-0.5"
      >
        {SHAPES_CATALOG.map((shape) => {
          const active = activeTool === shape.id
          const label = shape.shortcut ? `${shape.label} (${shape.shortcut})` : shape.label
          return (
            <button
              key={shape.id}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={active}
              onClick={() => {
                onSelectShape(shape.id)
                onClose()
              }}
              className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? 'bg-[#e0dfff] text-[#030064]'
                  : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
              }`}
            >
              <ShapeGlyph shapeId={shape.id} active={active} size={18} />
            </button>
          )
        })}
      </div>

      <div className="w-px h-5 bg-[#ececf2] mx-0.5 shrink-0" />

      <button
        type="button"
        onClick={onClose}
        aria-label="Close shapes picker"
        className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-[#6b7280] hover:bg-[#f3f3f8] hover:text-[#1b1b1f] transition-colors cursor-pointer"
      >
        <CloseIcon size={14} aria-hidden="true" />
      </button>
    </div>
  )
}
