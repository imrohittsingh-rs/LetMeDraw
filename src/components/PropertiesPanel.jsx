import {
  BACKGROUND_COLORS,
  EDGE_STYLES,
  FILL_STYLES,
  SLOPPINESS_LEVELS,
  STROKE_COLORS,
  STROKE_STYLES,
  STROKE_WIDTHS,
} from '../constants/canvasDefaults'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BringToFrontIcon,
  EdgesIcon,
  FillIcon,
  SendToBackIcon,
  SloppinessIcon,
  StrokeStyleIcon,
  StrokeWidthIcon,
} from './CanvasIcons'
import { ColorSwatchRow } from './ColorSwatchRow'
import TooltipBadge from './ToolTip'

export function StyleOptions({
  styleProps,
  hasSelection,
  onUpdateStyle,
  onLayerAction,
}) {
  const { fillStyle, strokeWidth, strokeStyle, sloppiness, edges, opacity } =
    styleProps

  return (
    <>
      {/* Fill */}
      <section>
        <p className="text-[11px] font-normal text-[#1b1b1f] mb-1.5">Fill</p>
        <div className="flex items-center gap-2">
          {FILL_STYLES.map((item) => {
            const active = fillStyle === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Fill ${item.label}`}
                aria-pressed={active}
                onClick={() => onUpdateStyle({ fillStyle: item.id })}
                className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
                }`}
              >
                <FillIcon styleId={item.id} size={16} />
                <TooltipBadge label={item.label} />
              </button>
            )
          })}
        </div>
      </section>

      {/* Stroke width */}
      <section>
        <p className="text-[11px] font-normal text-[#1b1b1f] mb-1.5">
          Stroke width
        </p>
        <div className="flex items-center gap-2">
          {STROKE_WIDTHS.map((item) => {
            const active = strokeWidth === item.value
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Stroke width ${item.label}`}
                aria-pressed={active}
                onClick={() => onUpdateStyle({ strokeWidth: item.value })}
                className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
                }`}
              >
                <StrokeWidthIcon widthId={item.id} size={16} />
                <TooltipBadge label={`${item.label} (${item.value}px)`} />
              </button>
            )
          })}
        </div>
      </section>

      {/* Stroke style */}
      <section>
        <p className="text-[11px] font-normal text-[#1b1b1f] mb-1.5">
          Stroke style
        </p>
        <div className="flex items-center gap-2">
          {STROKE_STYLES.map((item) => {
            const active = strokeStyle === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Stroke style ${item.label}`}
                aria-pressed={active}
                onClick={() => onUpdateStyle({ strokeStyle: item.id })}
                className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
                }`}
              >
                <StrokeStyleIcon styleId={item.id} size={16} />
                <TooltipBadge label={item.label} />
              </button>
            )
          })}
        </div>
      </section>

      {/* Sloppiness */}
      <section>
        <p className="text-[11px] font-normal text-[#1b1b1f] mb-1.5">
          Sloppiness
        </p>
        <div className="flex items-center gap-2">
          {SLOPPINESS_LEVELS.map((item) => {
            const active = sloppiness === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Sloppiness ${item.label}`}
                aria-pressed={active}
                onClick={() => onUpdateStyle({ sloppiness: item.id })}
                className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
                }`}
              >
                <SloppinessIcon level={item.id} size={16} />
                <TooltipBadge label={item.label} />
              </button>
            )
          })}
        </div>
      </section>

      {/* Edges */}
      <section>
        <p className="text-[11px] font-normal text-[#1b1b1f] mb-1.5">Edges</p>
        <div className="flex items-center gap-2">
          {EDGE_STYLES.map((item) => {
            const active = edges === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Edges ${item.label}`}
                aria-pressed={active}
                onClick={() => onUpdateStyle({ edges: item.id })}
                className={`group relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4]'
                }`}
              >
                <EdgesIcon edgeId={item.id} size={16} />
                <TooltipBadge label={item.label} />
              </button>
            )
          })}
        </div>
      </section>

      {/* Opacity */}
      <section>
        <p className="text-[11px] font-normal text-[#1b1b1f] mb-2">Opacity</p>
        <div className="relative flex items-center h-4">
          <div className="w-full h-1 rounded-full bg-[#ececf4] overflow-hidden pointer-events-none">
            <div
              className="h-full bg-[#a8a5f3]"
              style={{ width: `${opacity}%` }}
            />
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
        <div className="flex items-center justify-between text-[11px] text-[#495057] mt-1 tabular-nums">
          <span>0</span>
          <span>100</span>
        </div>
      </section>

      {/* Layers */}
      <section>
        <p className="text-[11px] font-normal text-[#1b1b1f] mb-1.5">Layers</p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Send to back"
            disabled={!hasSelection}
            onClick={() => onLayerAction('back')}
            className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4] disabled:opacity-45 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
          >
            <SendToBackIcon size={15} aria-hidden="true" />
            <TooltipBadge label="Send to back" />
          </button>

          <button
            type="button"
            aria-label="Send backward"
            disabled={!hasSelection}
            onClick={() => onLayerAction('backward')}
            className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4] disabled:opacity-45 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowDownIcon size={15} aria-hidden="true" />
            <TooltipBadge label="Send backward" />
          </button>

          <button
            type="button"
            aria-label="Bring forward"
            disabled={!hasSelection}
            onClick={() => onLayerAction('forward')}
            className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4] disabled:opacity-45 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowUpIcon size={15} aria-hidden="true" />
            <TooltipBadge label="Bring forward" align="right" />
          </button>

          <button
            type="button"
            aria-label="Bring to front"
            disabled={!hasSelection}
            onClick={() => onLayerAction('front')}
            className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4] disabled:opacity-45 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer"
          >
            <BringToFrontIcon size={15} aria-hidden="true" />
            <TooltipBadge label="Bring to front" align="right" />
          </button>
        </div>
      </section>
    </>
  )
}

export function PropertiesPanel({
  styleProps,
  hasSelection,
  onUpdateStyle,
  onLayerAction,
}) {
  const { strokeColor, backgroundColor } = styleProps

  return (
    <aside
      aria-label="Shape properties"
      className="hidden sm:block fixed top-[74px] left-4 z-20 w-[206px] max-h-[calc(100dvh-132px)] overflow-y-auto min-[720px]:overflow-visible bg-white rounded-xl border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.07),0_0_1px_rgba(0,0,0,0.06)] p-3.5 space-y-3"
    >
      <ColorSwatchRow
        label="Stroke"
        swatches={STROKE_COLORS}
        value={strokeColor}
        onChange={(hex) => onUpdateStyle({ strokeColor: hex })}
        pickerId="color-picker"
        pickerAriaLabel="Custom stroke color"
        pickerTooltip="Custom color"
        ariaPrefix="Stroke color"
      />

      <ColorSwatchRow
        label="Background"
        swatches={BACKGROUND_COLORS}
        value={backgroundColor}
        onChange={(hex) => onUpdateStyle({ backgroundColor: hex })}
        pickerAriaLabel="Custom background color"
        pickerTooltip="Custom background"
        fallbackPickerValue="#ffc9c9"
        ariaPrefix="Background color"
      />

      <StyleOptions
        styleProps={styleProps}
        hasSelection={hasSelection}
        onUpdateStyle={onUpdateStyle}
        onLayerAction={onLayerAction}
      />
    </aside>
  )
}
