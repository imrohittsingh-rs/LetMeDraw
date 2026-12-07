import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ARROW_TYPES,
  EDGE_STYLES,
  FILL_STYLES,
  FONT_FAMILIES,
  FONT_SIZES,
  SLOPPINESS_LEVELS,
  STROKE_STYLES,
  STROKE_WIDTHS,
  TEXT_ALIGNMENTS,
} from '../constants/canvasDefaults'
import {
  ArrowDownIcon,
  ArrowTypeIcon,
  ArrowUpIcon,
  BoldIcon,
  BringToFrontIcon,
  EdgesIcon,
  FillIcon,
  FontFamilyIcon,
  ItalicIcon,
  SendToBackIcon,
  SloppinessIcon,
  StrokeStyleIcon,
  StrokeWidthIcon,
  TextAlignIcon,
} from './CanvasIcons'
import TooltipBadge from './ToolTip'

const LAYER_ITEMS = [
  { id: 'back', label: 'Send to back', Icon: SendToBackIcon },
  { id: 'backward', label: 'Send backward', Icon: ArrowDownIcon },
  { id: 'forward', label: 'Bring forward', Icon: ArrowUpIcon, align: 'right' },
  { id: 'front', label: 'Bring to front', Icon: BringToFrontIcon, align: 'right' },
]

function SliderControl({
  title,
  min,
  max,
  step = 1,
  value,
  onChange,
  previewMode = null,
  previewColor = '#1e1e1e',
  previewOpacity = 100,
}) {
  const [draft, setDraft] = useState(null)
  const [previewPos, setPreviewPos] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const sectionRef = useRef(null)

  const numeric = Number(value)
  const clamped = Math.min(max, Math.max(min, Number.isNaN(numeric) ? min : numeric))
  const percent = max > min ? ((clamped - min) / (max - min)) * 100 : 0

  const showPreview = useCallback(() => {
    if (!previewMode || !sectionRef.current) return
    const sectionRect = sectionRef.current.getBoundingClientRect()
    const cardRect = sectionRef.current
      .closest('aside, [data-palette-card]')
      ?.getBoundingClientRect()
    const rightEdge = cardRect?.right ?? sectionRect.right
    setPreviewPos({
      left: Math.min(window.innerWidth - 68, rightEdge + 14),
      top: sectionRect.top + sectionRect.height / 2,
    })
  }, [previewMode])

  const hidePreview = useCallback(() => {
    setIsDragging(false)
    setPreviewPos(null)
  }, [])

  useEffect(() => {
    if (!isDragging) return
    window.addEventListener('pointerup', hidePreview)
    window.addEventListener('pointercancel', hidePreview)
    return () => {
      window.removeEventListener('pointerup', hidePreview)
      window.removeEventListener('pointercancel', hidePreview)
    }
  }, [hidePreview, isDragging])

  const commitDraft = () => {
    if (draft === null) return
    const parsed = Number(draft)
    if (!Number.isNaN(parsed) && draft.trim() !== '') {
      onChange(Math.min(max, Math.max(min, Math.round(parsed))))
    }
    setDraft(null)
  }

  const effectiveOpacity = previewMode === 'opacity' ? clamped : previewOpacity

  return (
    <section ref={sectionRef}>
      <p className="text-sm font-normal text-[#1b1b1f] mb-1.5">{title}</p>
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1 flex items-center h-5">
          <div className="relative w-full h-1.5 rounded-full bg-[#e4e5ea] overflow-hidden pointer-events-none">
            <div
              className="h-full rounded-full bg-[#7c4dff]"
              style={{ width: `${percent}%` }}
            />
            <span className="absolute right-1 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[#9ca3af]" />
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={clamped}
            aria-label={title}
            onPointerDown={() => {
              setIsDragging(true)
              showPreview()
            }}
            onChange={(e) => {
              setDraft(null)
              showPreview()
              onChange(Number(e.target.value))
            }}
            onBlur={hidePreview}
            className="range-slider absolute inset-0 bg-transparent"
          />
        </div>
        <input
          type="text"
          inputMode="numeric"
          aria-label={`${title} value`}
          value={draft ?? String(Math.round(clamped))}
          onFocus={showPreview}
          onChange={(e) => {
            const raw = e.target.value
            setDraft(raw)
            const parsed = Number(raw)
            if (!Number.isNaN(parsed) && raw.trim() !== '') {
              onChange(Math.min(max, Math.max(min, Math.round(parsed))))
            }
          }}
          onBlur={() => {
            commitDraft()
            hidePreview()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitDraft()
              e.currentTarget.blur()
            } else if (e.key === 'Escape') {
              setDraft(null)
              e.currentTarget.blur()
            }
          }}
          className="w-10 h-8 rounded-lg border border-black/12 bg-white text-center text-xs font-medium tabular-nums text-[#1b1b1f] outline-none focus:border-[#7c4dff]"
        />
      </div>

      {previewPos && previewMode && (
        <div
          aria-hidden="true"
          style={{ left: `${previewPos.left}px`, top: `${previewPos.top}px` }}
          className="fixed z-50 -translate-y-1/2 pointer-events-none w-10 h-10 flex items-center justify-center"
        >
          {previewMode === 'weight' ? (
            <span
              style={{
                width: `${clamped}px`,
                height: `${clamped}px`,
                backgroundColor: previewColor,
                opacity: Math.max(0.15, effectiveOpacity / 100),
              }}
              className="rounded-full"
            />
          ) : (
            <span
              style={{
                backgroundColor: previewColor,
                opacity: clamped / 100,
                boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)',
              }}
              className="w-10 h-10 rounded-full"
            />
          )}
        </div>
      )}
    </section>
  )
}

function OptionGroup({ title, items, current, getValue, getTooltip, onSelect, renderContent }) {
  return (
    <section>
      <p className="text-sm font-normal text-[#1b1b1f] mb-1.5">{title}</p>
      <div className="flex items-center gap-2">
        {items.map((item) => {
          const val = getValue(item)
          const active = current === val
          return (
            <button
              key={item.id}
              type="button"
              aria-label={`${title} ${item.label}`}
              aria-pressed={active}
              onClick={() => onSelect(val)}
              className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? 'bg-[#e0dfff] text-[#030064]'
                  : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
              }`}
            >
              {renderContent(item)}
              <TooltipBadge label={getTooltip ? getTooltip(item) : item.label} />
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function StyleOptions({
  styleProps,
  hasSelection,
  isTextMode = false,
  isArrowMode = false,
  isLineMode = false,
  isDrawMode = false,
  isIconMode = false,
  onUpdateStyle,
  onLayerAction,
}) {
  const {
    strokeColor = '#1e1e1e',
    fillStyle,
    arrowType = 'sharp',
    strokeWidth,
    strokeStyle,
    sloppiness,
    edges,
    opacity,
    fontFamily = 'hand',
    fontSize = 20,
    fontWeight = 'normal',
    fontStyle = 'normal',
    textAlign = 'left',
  } = styleProps

  return (
    <>
      {isTextMode ? (
        <>
          <OptionGroup
            title="Font family"
            items={FONT_FAMILIES}
            current={fontFamily}
            getValue={(item) => item.id}
            onSelect={(val) => onUpdateStyle({ fontFamily: val })}
            renderContent={(item) => <FontFamilyIcon familyId={item.id} size={15} />}
          />

          <OptionGroup
            title="Font size"
            items={FONT_SIZES}
            current={fontSize}
            getValue={(item) => item.value}
            getTooltip={(item) => `${item.label} (${item.value}px)`}
            onSelect={(val) => onUpdateStyle({ fontSize: val })}
            renderContent={(item) => (
              <span className="text-xs font-medium">{item.label}</span>
            )}
          />

          <section>
            <p className="text-sm font-normal text-[#1b1b1f] mb-1.5">
              Font style
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Bold"
                aria-pressed={fontWeight === 'bold'}
                onClick={() =>
                  onUpdateStyle({
                    fontWeight: fontWeight === 'bold' ? 'normal' : 'bold',
                  })
                }
                className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  fontWeight === 'bold'
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
                }`}
              >
                <BoldIcon size={15} aria-hidden="true" />
                <TooltipBadge label="Bold" />
              </button>

              <button
                type="button"
                aria-label="Italic"
                aria-pressed={fontStyle === 'italic'}
                onClick={() =>
                  onUpdateStyle({
                    fontStyle: fontStyle === 'italic' ? 'normal' : 'italic',
                  })
                }
                className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  fontStyle === 'italic'
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
                }`}
              >
                <ItalicIcon size={15} aria-hidden="true" />
                <TooltipBadge label="Italic" />
              </button>
            </div>
          </section>

          <OptionGroup
            title="Text align"
            items={TEXT_ALIGNMENTS}
            current={textAlign}
            getValue={(item) => item.id}
            onSelect={(val) => onUpdateStyle({ textAlign: val })}
            renderContent={(item) => <TextAlignIcon align={item.id} size={15} />}
          />
        </>
      ) : !isIconMode ? (
        <>
          {isArrowMode ? (
            <OptionGroup
              title="Arrow type"
              items={ARROW_TYPES}
              current={arrowType}
              getValue={(item) => item.id}
              onSelect={(val) => onUpdateStyle({ arrowType: val })}
              renderContent={(item) => <ArrowTypeIcon typeId={item.id} size={16} />}
            />
          ) : !(isLineMode || isDrawMode) ? (
            <OptionGroup
              title="Fill"
              items={FILL_STYLES}
              current={fillStyle}
              getValue={(item) => item.id}
              onSelect={(val) => onUpdateStyle({ fillStyle: val })}
              renderContent={(item) => <FillIcon styleId={item.id} size={16} />}
            />
          ) : null}

          {isDrawMode ? (
            <SliderControl
              title="Weight"
              min={1}
              max={40}
              value={strokeWidth}
              previewMode="weight"
              previewColor={strokeColor}
              previewOpacity={opacity}
              onChange={(val) => onUpdateStyle({ strokeWidth: val })}
            />
          ) : (
            <OptionGroup
              title="Stroke width"
              items={STROKE_WIDTHS}
              current={strokeWidth}
              getValue={(item) => item.value}
              getTooltip={(item) => `${item.label} (${item.value}px)`}
              onSelect={(val) => onUpdateStyle({ strokeWidth: val })}
              renderContent={(item) => <StrokeWidthIcon widthId={item.id} size={16} />}
            />
          )}

          {!isDrawMode && (
            <>
              <OptionGroup
                title="Stroke style"
                items={STROKE_STYLES}
                current={strokeStyle}
                getValue={(item) => item.id}
                onSelect={(val) => onUpdateStyle({ strokeStyle: val })}
                renderContent={(item) => <StrokeStyleIcon styleId={item.id} size={16} />}
              />

              <OptionGroup
                title="Sloppiness"
                items={SLOPPINESS_LEVELS}
                current={sloppiness}
                getValue={(item) => item.id}
                onSelect={(val) => onUpdateStyle({ sloppiness: val })}
                renderContent={(item) => <SloppinessIcon level={item.id} size={16} />}
              />

              {!(isLineMode || isArrowMode) && (
                <OptionGroup
                  title="Edges"
                  items={EDGE_STYLES}
                  current={edges}
                  getValue={(item) => item.id}
                  onSelect={(val) => onUpdateStyle({ edges: val })}
                  renderContent={(item) => <EdgesIcon edgeId={item.id} size={16} />}
                />
              )}
            </>
          )}
        </>
      ) : null}

      {/* Opacity */}
      <SliderControl
        title="Opacity"
        min={0}
        max={100}
        value={opacity}
        previewMode="opacity"
        previewColor={strokeColor}
        onChange={(val) => onUpdateStyle({ opacity: val })}
      />

      {/* Layers */}
      <section>
        <p className="text-sm font-normal text-[#1b1b1f] mb-1.5">Layers</p>
        <div className="flex items-center gap-1.5">
          {LAYER_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              disabled={!hasSelection}
              onClick={() => onLayerAction(item.id)}
              className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4] disabled:opacity-45 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
            >
              <item.Icon size={15} aria-hidden="true" />
              <TooltipBadge label={item.label} align={item.align} />
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
