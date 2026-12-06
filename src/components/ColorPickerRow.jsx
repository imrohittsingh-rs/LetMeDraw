import TooltipBadge from './ToolTip'

export function ColorPickerRow({
  label,
  swatches,
  value,
  onChange,
  pickerId,
  pickerAriaLabel,
  pickerTooltip,
  fallbackPickerValue = '#1e1e1e',
  ariaPrefix,
}) {
  const isTransparentValue = value === 'transparent'

  return (
    <section>
      <p className="text-[11px] font-normal text-[#1b1b1f] mb-1.5">{label}</p>
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-1.5">
          {swatches.map((swatch, index) => {
            const isTransparent = swatch.hex === 'transparent'
            const selected = value.toLowerCase() === swatch.hex.toLowerCase()
            return (
              <button
                key={swatch.hex}
                type="button"
                aria-label={`${ariaPrefix} ${swatch.name}`}
                aria-pressed={selected}
                onClick={() => onChange(swatch.hex)}
                className={`group relative w-[22px] h-[22px] rounded-[5px] flex items-center justify-center cursor-pointer transition-transform ${
                  isTransparent ? 'bg-checkerboard border border-black/10' : ''
                } ${
                  selected
                    ? 'ring-1 ring-[#5b57d1] ring-offset-2 ring-offset-white'
                    : 'hover:scale-105'
                }`}
                style={
                  isTransparent ? undefined : { backgroundColor: swatch.hex }
                }
              >
                <TooltipBadge
                  label={swatch.name}
                  align={index >= 3 ? 'right' : 'center'}
                />
              </button>
            )
          })}
        </div>

        <div className="w-px h-5 bg-[#ececf2] mx-0.5 shrink-0" />

        <label
          className={`group relative w-[22px] h-[22px] rounded-[5px] border border-black/10 cursor-pointer shrink-0 flex items-center justify-center ${
            isTransparentValue ? 'bg-checkerboard' : ''
          }`}
          style={isTransparentValue ? undefined : { backgroundColor: value }}
        >
          <input
            type="color"
            id={pickerId}
            value={isTransparentValue ? fallbackPickerValue : value}
            onChange={(e) => onChange(e.target.value)}
            aria-label={pickerAriaLabel}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
          <TooltipBadge label={pickerTooltip} align="right" />
        </label>
      </div>
    </section>
  )
}
