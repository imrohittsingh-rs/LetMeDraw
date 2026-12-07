import { useCallback, useRef, useState } from 'react'
import {
  BACKGROUND_COLORS,
  DRAW_TOOL_IDS,
  DRAW_TOOLS,
  STROKE_COLORS,
} from '../constants/canvasDefaults'
import { isShapeType, SHAPES_CATALOG } from '../constants/shapesCatalog'
import { useOutsideClick } from '../hooks/useOutsideClick'
import {
  CopyIcon,
  IconsIcon,
  ImageIcon,
  LaserIcon,
  LockIcon,
  MoreVerticalIcon,
  RedoIcon,
  ScribbleIcon,
  SlidersIcon,
  ToolIcon,
  TrashIcon,
  UndoIcon,
  UnlockIcon,
} from './CanvasIcons'
import { ShapeGlyph, ShapesMenuIcon } from './ShapePicker'
import { StyleOptions } from './StyleOptions'

const LINE_TOOLS = [
  { id: 'arrow', label: 'Arrow' },
  { id: 'line', label: 'Line' },
]

const BTN_SM =
  'w-7 h-7 min-[360px]:w-8 min-[360px]:h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer'
const BTN_BAR =
  'w-8 h-8 min-[380px]:w-9 min-[380px]:h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer'

function isLightColor(hex) {
  if (!hex || hex === 'transparent') return true
  const c = hex.replace('#', '')
  if (c.length !== 6) return false
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16))
  return (r * 299 + g * 587 + b * 114) / 1000 > 165
}

function ColorPopover({ title, swatches, value, fallback, onChange }) {
  const [draftHex, setDraftHex] = useState(null)
  const activeHex = draftHex ?? value
  const isTransparent = value === 'transparent'

  const handleHexChange = (raw) => {
    const trimmed = raw.trim()
    setDraftHex(trimmed)
    if (trimmed.toLowerCase() === 'transparent') return onChange('transparent')
    const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) onChange(normalized.toLowerCase())
  }

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium">{title}</p>
      <section>
        <p className="text-sm text-[#495057] mb-2">Colors</p>
        <div className="grid grid-cols-5 gap-2">
          {swatches.map((s) => {
            const transp = s.hex === 'transparent'
            const selected = value.toLowerCase() === s.hex.toLowerCase()
            return (
              <button
                key={s.hex}
                type="button"
                aria-label={`${title} color ${s.name}`}
                aria-pressed={selected}
                onClick={() => {
                  setDraftHex(null)
                  onChange(s.hex)
                }}
                className={`w-8 h-8 rounded-lg transition-transform active:scale-95 cursor-pointer ${
                  transp ? 'bg-checkerboard border border-black/10' : ''
                } ${selected ? 'ring-2 ring-[#5b57d1] ring-offset-2 ring-offset-white' : ''}`}
                style={transp ? undefined : { backgroundColor: s.hex }}
              />
            )
          })}
          <label
            aria-label={`Custom ${title.toLowerCase()} color`}
            className={`relative w-8 h-8 rounded-lg border border-black/15 cursor-pointer overflow-hidden ${
              isTransparent ? 'bg-checkerboard' : ''
            }`}
            style={isTransparent ? undefined : { backgroundColor: value }}
          >
            <input
              type="color"
              value={isTransparent ? fallback : value}
              onChange={(e) => {
                setDraftHex(null)
                onChange(e.target.value)
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>
      </section>
      <section>
        <p className="text-sm text-[#495057] mb-1.5">Hex code</p>
        <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-black/10 bg-[#fafafc]">
          <span className="text-xs text-[#6b7280] select-none">#</span>
          <input
            type="text"
            value={activeHex.startsWith('#') ? activeHex.slice(1) : activeHex}
            onChange={(e) => handleHexChange(e.target.value)}
            onBlur={() => setDraftHex(null)}
            aria-label={`${title} hex code`}
            className="w-full bg-transparent text-xs font-mono outline-none"
          />
        </div>
      </section>
    </div>
  )
}

export function MobileControls({
  activeTool,
  hasSelection,
  showProperties,
  isTextMode = false,
  isArrowMode = false,
  isLineMode = false,
  isDrawMode = false,
  isIconMode = false,
  toolLocked = false,
  styleProps,
  canUndo,
  canRedo,
  onSelectTool,
  onToggleToolLock,
  onInsertImage,
  onOpenIconPicker,
  onOpenShapePicker,
  onUpdateStyle,
  onLayerAction,
  onUndo,
  onRedo,
  onDuplicateSelected,
  onDeleteSelected,
  onClearCanvas,
}) {
  const [activePopover, setActivePopover] = useState(null)
  const [lastShapeTool, setLastShapeTool] = useState('rectangle')
  const [lastLineTool, setLastLineTool] = useState('arrow')
  const [lastDrawTool, setLastDrawTool] = useState('pen')
  const rootRef = useRef(null)

  const { strokeColor, backgroundColor } = styleProps
  const isShapeActive = isShapeType(activeTool)
  const isLineActive = LINE_TOOLS.some((t) => t.id === activeTool)
  const isDrawActive = DRAW_TOOL_IDS.has(activeTool)

  const hideBackground = isArrowMode || isLineMode

  const visiblePopover =
    !showProperties && ['stroke', 'background', 'style'].includes(activePopover)
      ? null
      : hideBackground && activePopover === 'background'
        ? null
        : activePopover

  const closePopover = useCallback(() => setActivePopover(null), [])

  useOutsideClick(rootRef, Boolean(visiblePopover), closePopover)

  const handleSelectTool = (toolId) => {
    if (isShapeType(toolId)) setLastShapeTool(toolId)
    else if (LINE_TOOLS.some((t) => t.id === toolId)) setLastLineTool(toolId)
    else if (DRAW_TOOL_IDS.has(toolId)) setLastDrawTool(toolId)
    setActivePopover(null)
    onSelectTool(toolId)
  }

  const togglePopover = (name) =>
    setActivePopover((prev) => (prev === name ? null : name))

  const subToolbarTools = isShapeActive
    ? SHAPES_CATALOG
    : isLineActive
      ? LINE_TOOLS
      : isDrawActive
        ? DRAW_TOOLS
        : null

  const pointerLeft =
    visiblePopover === 'stroke'
      ? 'left-3'
      : visiblePopover === 'background'
        ? 'left-[48px]'
        : hideBackground
          ? 'left-[48px]'
          : 'left-[84px]'

  const toolbarItems = [
    { id: 'hand', label: 'Hand (Pan)', toolId: 'hand', active: activeTool === 'hand' },
    { id: 'select', label: 'Selection', toolId: 'select', active: activeTool === 'select' },
    { id: 'pen', label: 'Draw', toolId: isDrawActive ? activeTool : lastDrawTool, active: isDrawActive },
    { id: 'eraser', label: 'Eraser', toolId: 'eraser', active: activeTool === 'eraser' },
    { id: 'shapes', label: 'Shapes', toolId: isShapeActive ? activeTool : lastShapeTool, active: isShapeActive },
    { id: 'lines', label: 'Arrows and lines', toolId: isLineActive ? activeTool : lastLineTool, active: isLineActive },
    { id: 'text', label: 'Text', toolId: 'text', active: activeTool === 'text' },
    { id: 'note', label: 'Sticky Note', toolId: 'note', active: activeTool === 'note' },
  ]

  const rightActions = [
    { label: 'Undo', disabled: !canUndo, onClick: onUndo, Icon: UndoIcon },
    { label: 'Redo', disabled: !canRedo, onClick: onRedo, Icon: RedoIcon },
    { label: 'Delete selected', disabled: !hasSelection, onClick: onDeleteSelected, Icon: TrashIcon },
  ]

  const moreItems = [
    { label: 'Insert image', onClick: onInsertImage, Icon: ImageIcon },
    { label: 'Insert icon', onClick: onOpenIconPicker, Icon: IconsIcon },
    { label: 'More shapes', onClick: onOpenShapePicker, Icon: ShapesMenuIcon },
    {
      label: 'Laser pointer',
      active: activeTool === 'laser',
      onClick: () => handleSelectTool('laser'),
      Icon: LaserIcon,
    },
    {
      label: toolLocked ? 'Unlock tool' : 'Lock tool',
      active: toolLocked,
      onClick: onToggleToolLock,
      Icon: toolLocked ? LockIcon : UnlockIcon,
    },
    { label: 'Duplicate selected', divider: true, disabled: !hasSelection, onClick: onDuplicateSelected, Icon: CopyIcon },
    { label: 'Delete selected', disabled: !hasSelection, onClick: onDeleteSelected, Icon: TrashIcon },
    { label: 'Clear canvas', divider: true, danger: true, onClick: onClearCanvas, Icon: TrashIcon },
  ]

  return (
    <div ref={rootRef} className="sm:hidden">
      {/* Row above bottom toolbar: style triggers (left) + undo/redo/delete (right) */}
      <div className="fixed bottom-[68px] inset-x-3 z-40 flex items-center justify-between pointer-events-none">
        <div className="relative pointer-events-auto">
          {showProperties && (
            <div className="flex items-center gap-1 min-[380px]:gap-1.5">
              <button
                type="button"
                aria-label="Stroke color"
                aria-expanded={visiblePopover === 'stroke'}
                onClick={() => togglePopover('stroke')}
                className={`${BTN_SM} border border-black/15 shadow-[0_1px_3px_rgba(0,0,0,0.08)] active:scale-95 ${
                  visiblePopover === 'stroke' ? 'ring-2 ring-[#5b57d1] ring-offset-1' : ''
                }`}
                style={{ backgroundColor: strokeColor }}
              >
                <ScribbleIcon
                  size={17}
                  className={isLightColor(strokeColor) ? 'text-[#1e1e1e]' : 'text-white'}
                  aria-hidden="true"
                />
              </button>

              {!hideBackground && (
                <button
                  type="button"
                  aria-label="Background color"
                  aria-expanded={visiblePopover === 'background'}
                  onClick={() => togglePopover('background')}
                  className={`${BTN_SM} border border-black/15 shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:scale-95 ${
                    backgroundColor === 'transparent' ? 'bg-checkerboard' : ''
                  } ${visiblePopover === 'background' ? 'ring-2 ring-[#5b57d1] ring-offset-1' : ''}`}
                  style={backgroundColor === 'transparent' ? undefined : { backgroundColor }}
                />
              )}

              <button
                type="button"
                aria-label="More style properties"
                aria-expanded={visiblePopover === 'style'}
                onClick={() => togglePopover('style')}
                className={`${BTN_SM} ${
                  visiblePopover === 'style'
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'bg-[#f6f6f9] border border-black/8 text-[#1b1b1f] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                }`}
              >
                <SlidersIcon size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          {showProperties && ['stroke', 'background', 'style'].includes(visiblePopover) && (
            <div
              className={`absolute bottom-full left-0 z-40 ${
                isShapeActive
                  ? 'mb-[52px]'
                  : subToolbarTools
                    ? 'mb-[52px] min-[410px]:mb-3'
                    : 'mb-3'
              }`}
            >
              <div
                data-palette-card
                className={`relative w-[224px] overflow-y-auto panel-scroll bg-white rounded-xl border border-black/8 shadow-[0_6px_24px_rgba(0,0,0,0.12)] p-3.5 text-[#1b1b1f] space-y-3 ${
                  isShapeActive
                    ? 'max-h-[calc(100dvh-210px)]'
                    : subToolbarTools
                      ? 'max-h-[calc(100dvh-210px)] min-[410px]:max-h-[calc(100dvh-165px)]'
                      : 'max-h-[calc(100dvh-165px)]'
                }`}
              >
                {visiblePopover === 'stroke' && (
                  <ColorPopover
                    title="Stroke"
                    swatches={STROKE_COLORS}
                    value={strokeColor}
                    fallback="#1e1e1e"
                    onChange={(hex) => onUpdateStyle({ strokeColor: hex })}
                  />
                )}
                {visiblePopover === 'background' && (
                  <ColorPopover
                    title="Background"
                    swatches={BACKGROUND_COLORS}
                    value={backgroundColor}
                    fallback="#ffc9c9"
                    onChange={(hex) => onUpdateStyle({ backgroundColor: hex })}
                  />
                )}
                {visiblePopover === 'style' && (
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
                )}
              </div>
              <div
                className={`absolute -bottom-1.5 ${pointerLeft} w-3 h-3 rotate-45 bg-white border-r border-b border-black/8 ${
                  isShapeActive
                    ? 'hidden'
                    : subToolbarTools
                      ? 'hidden min-[410px]:block'
                      : ''
                }`}
              />
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-0.5 ml-auto">
          {rightActions.map((act) => (
            <button
              key={act.label}
              type="button"
              onClick={act.onClick}
              disabled={act.disabled}
              aria-label={act.label}
              className={`${BTN_SM} text-[#1b1b1f] hover:bg-[#ececf4]/70 disabled:opacity-35 disabled:cursor-not-allowed`}
            >
              <act.Icon size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      {/* Floating Shape / Connector Sub-toolbar */}
      {subToolbarTools && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-24px)] overflow-x-auto panel-scroll flex items-center gap-1 bg-white rounded-xl border border-black/8 shadow-[0_2px_10px_rgba(0,0,0,0.09),0_0_1px_rgba(0,0,0,0.06)] p-1 ${
            isShapeActive ? 'bottom-[108px]' : 'bottom-[108px] min-[410px]:bottom-[66px]'
          }`}
        >
          {subToolbarTools.map((tool) => {
            const active = activeTool === tool.id
            return (
              <button
                key={tool.id}
                type="button"
                aria-label={tool.label}
                aria-pressed={active}
                onClick={() => handleSelectTool(tool.id)}
                className={`${BTN_SM} shrink-0 ${
                  active ? 'bg-[#e0dfff] text-[#030064]' : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
                }`}
              >
                {isShapeActive ? (
                  <ShapeGlyph shapeId={tool.id} active={active} size={17} />
                ) : (
                  <ToolIcon toolId={tool.id} active={active} size={17} />
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Bottom Main Toolbar */}
      <div className="fixed bottom-3 inset-x-3 z-30">
        <div className="relative flex items-center justify-between bg-white rounded-xl border border-black/8 shadow-[0_2px_10px_rgba(0,0,0,0.08),0_0_1px_rgba(0,0,0,0.06)] px-1.5 py-1.5">
          {toolbarItems.map((item) => (
            <button
              key={item.id}
              type="button"
              data-tool={item.toolId}
              aria-label={item.label}
              aria-pressed={item.active}
              onClick={() => handleSelectTool(item.toolId)}
              className={`${BTN_BAR} ${
                item.active ? 'bg-[#e0dfff] text-[#030064]' : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
              }`}
            >
              <ToolIcon toolId={item.toolId} active={item.active} size={18} />
            </button>
          ))}

          <button
            type="button"
            aria-label={activeTool === 'laser' ? 'Laser pointer (More options)' : 'More options'}
            aria-expanded={visiblePopover === 'more'}
            onClick={() => togglePopover('more')}
            className={`${BTN_BAR} ${
              visiblePopover === 'more' || activeTool === 'laser'
                ? 'bg-[#e0dfff] text-[#030064]'
                : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
            }`}
          >
            {activeTool === 'laser' ? (
              <LaserIcon size={17} aria-hidden="true" />
            ) : (
              <MoreVerticalIcon size={17} aria-hidden="true" />
            )}
          </button>

          {visiblePopover === 'more' && (
            <div className="absolute bottom-full right-0 mb-2.5 z-40 w-48 bg-white rounded-xl border border-black/8 shadow-[0_6px_20px_rgba(0,0,0,0.12)] p-1.5 text-xs text-[#1b1b1f]">
              {moreItems.map((item) => (
                <div key={item.label}>
                  {item.divider && <div className="my-1 h-px bg-[#ececf2]" />}
                  <button
                    type="button"
                    disabled={item.disabled}
                    onClick={() => {
                      item.onClick()
                      setActivePopover(null)
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                      item.danger
                        ? 'text-[#e03131] hover:bg-[#fff5f5]'
                        : item.active
                          ? 'bg-[#e0dfff] text-[#030064]'
                          : 'hover:bg-[#f3f3f8] disabled:opacity-40 disabled:pointer-events-none'
                    }`}
                  >
                    <item.Icon size={15} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
