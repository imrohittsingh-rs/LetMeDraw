import { BACKGROUND_COLORS, STROKE_COLORS } from '../constants/canvasDefaults'
import { ColorPickerRow } from './ColorPickerRow'
import { StyleOptions } from './StyleOptions'

export function PropertiesPanel({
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
  const { strokeColor, backgroundColor } = styleProps

  return (
    <aside
      aria-label="Shape properties"
      className="hidden sm:block fixed top-[74px] left-4 z-20 w-[212px] max-h-[calc(100dvh-140px)] overflow-y-auto overflow-x-hidden panel-scroll [@media(min-height:800px)]:overflow-visible bg-white rounded-xl border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.07),0_0_1px_rgba(0,0,0,0.06)] p-3.5 space-y-3"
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
        isDrawMode={isDrawMode}
        isIconMode={isIconMode}
        onUpdateStyle={onUpdateStyle}
        onLayerAction={onLayerAction}
      />
    </aside>
  )
}
