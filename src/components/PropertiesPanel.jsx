import { BACKGROUND_COLORS, STROKE_COLORS } from '../constants/canvasDefaults'
import { CopyIcon, TrashIcon } from './CanvasIcons'
import { ColorPickerRow } from './ColorPickerRow'
import { StyleOptions } from './StyleOptions'
import TooltipBadge from './ToolTip'

export function PropertiesPanel({
  styleProps,
  hasSelection,
  isTextMode = false,
  isArrowMode = false,
  isLineMode = false,
  isIconMode = false,
  onUpdateStyle,
  onLayerAction,
  onDuplicateSelected,
  onDeleteSelected,
}) {
  const { strokeColor, backgroundColor } = styleProps

  return (
    <aside
      aria-label="Shape properties"
      className="hidden sm:block fixed top-[74px] left-4 z-20 w-[212px] max-h-[calc(100dvh-140px)] overflow-y-auto overflow-x-hidden panel-scroll [@media(min-height:860px)]:overflow-visible bg-white rounded-xl border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.07),0_0_1px_rgba(0,0,0,0.06)] p-3.5 space-y-3"
    >
      <ColorPickerRow
        label="Stroke"
        swatches={STROKE_COLORS}
        value={strokeColor}
        onChange={(hex) => onUpdateStyle({ strokeColor: hex })}
        pickerId="color-picker"
        pickerAriaLabel="Custom stroke color"
        pickerTooltip="Custom color"
        ariaPrefix="Stroke color"
      />

      {!(isArrowMode || isLineMode) && (
        <ColorPickerRow
          label="Background"
          swatches={BACKGROUND_COLORS}
          value={backgroundColor}
          onChange={(hex) => onUpdateStyle({ backgroundColor: hex })}
          pickerAriaLabel="Custom background color"
          pickerTooltip="Custom background"
          fallbackPickerValue="#ffc9c9"
          ariaPrefix="Background color"
        />
      )}

      <StyleOptions
        styleProps={styleProps}
        hasSelection={hasSelection}
        isTextMode={isTextMode}
        isArrowMode={isArrowMode}
        isLineMode={isLineMode}
        isIconMode={isIconMode}
        onUpdateStyle={onUpdateStyle}
        onLayerAction={onLayerAction}
      />

      {hasSelection && (
        <section>
          <p className="text-sm font-normal text-[#1b1b1f] mb-1.5">
            Actions
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Duplicate selected"
              onClick={onDuplicateSelected}
              className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4] flex items-center justify-center transition-colors cursor-pointer"
            >
              <CopyIcon size={15} aria-hidden="true" />
              <TooltipBadge label="Duplicate (Ctrl+D)" />
            </button>
            <button
              type="button"
              aria-label="Delete selected"
              onClick={onDeleteSelected}
              className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#fff5f5] hover:text-[#e03131] flex items-center justify-center transition-colors cursor-pointer"
            >
              <TrashIcon size={15} aria-hidden="true" />
              <TooltipBadge label="Delete (Del)" />
            </button>
          </div>
        </section>
      )}
    </aside>
  )
}
