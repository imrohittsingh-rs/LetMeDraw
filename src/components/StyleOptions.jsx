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
  isIconMode = false,
  onUpdateStyle,
  onLayerAction,
}) {
  const {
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
          ) : !isLineMode ? (
            <OptionGroup
              title="Fill"
              items={FILL_STYLES}
              current={fillStyle}
              getValue={(item) => item.id}
              onSelect={(val) => onUpdateStyle({ fillStyle: val })}
              renderContent={(item) => <FillIcon styleId={item.id} size={16} />}
            />
          ) : null}

          <OptionGroup
            title="Stroke width"
            items={STROKE_WIDTHS}
            current={strokeWidth}
            getValue={(item) => item.value}
            getTooltip={(item) => `${item.label} (${item.value}px)`}
            onSelect={(val) => onUpdateStyle({ strokeWidth: val })}
            renderContent={(item) => <StrokeWidthIcon widthId={item.id} size={16} />}
          />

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

          <OptionGroup
            title="Edges"
            items={EDGE_STYLES}
            current={edges}
            getValue={(item) => item.id}
            onSelect={(val) => onUpdateStyle({ edges: val })}
            renderContent={(item) => <EdgesIcon edgeId={item.id} size={16} />}
          />
        </>
      ) : null}

      {/* Opacity */}
      <section>
        <p className="text-sm font-normal text-[#1b1b1f] mb-2">Opacity</p>
        <div className="relative flex items-center h-4">
          <div className="w-full h-1 rounded-full bg-[#ececf4] overflow-hidden pointer-events-none">
            <div className="h-full bg-[#a8a5f3]" style={{ width: `${opacity}%` }} />
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={opacity}
            aria-label="Opacity"
            onChange={(e) => onUpdateStyle({ opacity: Number(e.target.value) })}
            className="opacity-slider absolute inset-0 bg-transparent"
          />
        </div>
        <div className="flex items-center justify-between text-sm text-[#495057] mt-1 tabular-nums">
          <span>0</span>
          <span>100</span>
        </div>
      </section>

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
