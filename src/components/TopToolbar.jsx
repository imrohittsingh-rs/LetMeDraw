import { useCallback, useRef, useState } from 'react'
import { DRAW_TOOL_IDS, DRAW_TOOLS, TOP_TOOLS } from '../constants/canvasDefaults'
import { isShapeType, SHAPES_BY_ID } from '../constants/shapesCatalog'
import { useOutsideClick } from '../hooks/useOutsideClick'
import {
  CopyIcon,
  IconsIcon,
  ImageIcon,
  LaserIcon,
  LockIcon,
  MoreVerticalIcon,
  ToolIcon,
  TrashIcon,
  UnlockIcon,
} from './CanvasIcons'
import { ShapeGlyph, ShapesMenuIcon } from './ShapePicker'
import TooltipBadge from './ToolTip'

export function TopToolbar({
  activeTool,
  hasSelection,
  toolLocked = false,
  onSelectTool,
  onToggleToolLock,
  onInsertImage,
  onOpenIconPicker,
  onOpenShapePicker,
  onDuplicateSelected,
  onDeleteSelected,
  onClearCanvas,
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const [drawMenuOpen, setDrawMenuOpen] = useState(false)
  const [lastDrawTool, setLastDrawTool] = useState('pen')
  const moreRef = useRef(null)
  const drawMenuRef = useRef(null)
  const closeMore = useCallback(() => setMoreOpen(false), [])
  const closeDrawMenu = useCallback(() => setDrawMenuOpen(false), [])

  useOutsideClick(moreRef, moreOpen, closeMore)
  useOutsideClick(drawMenuRef, drawMenuOpen, closeDrawMenu)

  const isDrawActive = DRAW_TOOL_IDS.has(activeTool)
  const displayDrawTool = isDrawActive ? activeTool : lastDrawTool
  const drawMenuItems = DRAW_TOOLS

  const isExtraShapeActive =
    isShapeType(activeTool) && !TOP_TOOLS.some((t) => t.id === activeTool)
  const extraShapeLabel = isExtraShapeActive
    ? SHAPES_BY_ID[activeTool]?.label || 'More shapes'
    : 'More shapes'

  const moreItems = [
    { label: 'Insert image', shortcut: 'Shift+I', onClick: onInsertImage, Icon: ImageIcon },
    { label: 'Insert icon', shortcut: 'I', onClick: onOpenIconPicker, Icon: IconsIcon },
    {
      label: 'More shapes',
      shortcut: 'S',
      active: isExtraShapeActive,
      onClick: onOpenShapePicker,
      Icon: ShapesMenuIcon,
    },
    {
      label: 'Laser pointer',
      shortcut: 'U',
      active: activeTool === 'laser',
      onClick: () => onSelectTool('laser'),
      Icon: LaserIcon,
    },
    { label: 'Duplicate selected', divider: true, disabled: !hasSelection, onClick: onDuplicateSelected, Icon: CopyIcon },
    { label: 'Delete selected', disabled: !hasSelection, onClick: onDeleteSelected, Icon: TrashIcon },
    { label: 'Clear canvas', divider: true, danger: true, onClick: onClearCanvas, Icon: TrashIcon },
  ]

  return (
    <div className="hidden sm:block fixed top-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-5.5rem)]">
      <div className="flex items-center gap-0.5 bg-white rounded-xl border border-black/6 shadow-[0_1px_6px_rgba(0,0,0,0.08),0_0_1px_rgba(0,0,0,0.06)] px-1.5 py-1 overflow-x-auto sm:overflow-visible">
        <button
          type="button"
          aria-pressed={toolLocked}
          aria-label="Keep selected tool active after drawing (Q)"
          onClick={onToggleToolLock}
          className={`group relative w-9 h-9 shrink-0 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            toolLocked
              ? 'bg-[#e0dfff] text-[#030064]'
              : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
          }`}
        >
          {toolLocked ? (
            <LockIcon size={16} aria-hidden="true" />
          ) : (
            <UnlockIcon size={16} aria-hidden="true" />
          )}
          <span
            className={`absolute bottom-0.5 right-1 text-[9px] font-medium leading-none pointer-events-none ${
              toolLocked ? 'text-[#5b57d1]' : 'text-[#868e96]'
            }`}
          >
            Q
          </span>
          <TooltipBadge label="Keep selected tool active (Q)" align="left" />
        </button>

        <div className="w-px h-5 bg-[#ececf2] mx-0.5 shrink-0" />

        {TOP_TOOLS.map((tool) => {
          if (tool.id === 'pen') {
            const activeDrawLabel =
              DRAW_TOOLS.find((d) => d.id === displayDrawTool)?.label || 'Draw'
            return (
              <div key={tool.id} ref={drawMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  data-tool={displayDrawTool}
                  aria-pressed={isDrawActive}
                  aria-expanded={drawMenuOpen}
                  aria-label={`${activeDrawLabel} (${tool.shortcut})`}
                  onClick={() => {
                    if (!isDrawActive) {
                      onSelectTool(displayDrawTool)
                      setDrawMenuOpen(true)
                    } else {
                      setDrawMenuOpen((prev) => !prev)
                    }
                  }}
                  className={`group relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    isDrawActive
                      ? 'bg-[#e0dfff] text-[#030064]'
                      : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
                  }`}
                >
                  <ToolIcon toolId={displayDrawTool} active={isDrawActive} size={17} />
                  <span
                    className={`absolute bottom-0.5 right-1 text-[9px] font-medium leading-none pointer-events-none ${
                      isDrawActive ? 'text-[#5b57d1]' : 'text-[#868e96]'
                    }`}
                  >
                    {tool.shortcut}
                  </span>
                  {!drawMenuOpen && (
                    <TooltipBadge label={`${activeDrawLabel} (${tool.shortcut})`} />
                  )}
                </button>

                {drawMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Drawing tools"
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 z-40 w-40 bg-white rounded-xl border border-black/8 shadow-[0_6px_24px_rgba(0,0,0,0.1)] p-1.5 text-[13px] text-[#1b1b1f]"
                  >
                    {drawMenuItems.map((item) => {
                      const itemActive = activeTool === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={itemActive}
                          onClick={() => {
                            setLastDrawTool(item.id)
                            onSelectTool(item.id)
                            setDrawMenuOpen(false)
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                            itemActive
                              ? 'bg-[#e0dfff] text-[#030064] font-medium'
                              : 'hover:bg-[#f3f3f8]'
                          }`}
                        >
                          <ToolIcon toolId={item.id} active={itemActive} size={15} />
                          <span>{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          }

          const isActive = activeTool === tool.id
          return (
            <button
              key={tool.id}
              type="button"
              data-tool={tool.id}
              aria-pressed={isActive}
              aria-label={`${tool.label} (${tool.shortcut})`}
              onClick={() => {
                setDrawMenuOpen(false)
                onSelectTool(tool.id)
              }}
              className={`group relative w-9 h-9 shrink-0 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#e0dfff] text-[#030064]'
                  : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
              }`}
            >
              <ToolIcon toolId={tool.id} active={isActive} size={17} />
              {tool.showShortcut && (
                <span
                  className={`absolute bottom-0.5 right-1 text-[9px] font-medium leading-none pointer-events-none ${
                    isActive ? 'text-[#5b57d1]' : 'text-[#868e96]'
                  }`}
                >
                  {tool.shortcut}
                </span>
              )}
              <TooltipBadge label={`${tool.label} (${tool.shortcut})`} />
            </button>
          )
        })}

        <div ref={moreRef} className="relative shrink-0">
          <button
            type="button"
            aria-label={
              activeTool === 'laser'
                ? 'Laser pointer (More options)'
                : isExtraShapeActive
                  ? `${extraShapeLabel} (More options)`
                  : 'More options'
            }
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`group relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              activeTool === 'laser' || isExtraShapeActive
                ? 'bg-[#e0dfff] text-[#030064]'
                : 'text-[#1b1b1f] hover:bg-[#f3f3fa]'
            }`}
          >
            {activeTool === 'laser' ? (
              <>
                <LaserIcon size={17} aria-hidden="true" />
                <span className="absolute bottom-0.5 right-1 text-[9px] font-medium leading-none pointer-events-none text-[#5b57d1]">
                  U
                </span>
              </>
            ) : isExtraShapeActive ? (
              <ShapeGlyph shapeId={activeTool} active size={17} />
            ) : (
              <MoreVerticalIcon size={16} aria-hidden="true" />
            )}
            {!moreOpen && (
              <TooltipBadge
                label={
                  activeTool === 'laser'
                    ? 'Laser pointer (U)'
                    : isExtraShapeActive
                      ? extraShapeLabel
                      : 'More options'
                }
                align="right"
              />
            )}
          </button>

          {moreOpen && (
            <div className="absolute top-full right-[-6px] mt-2.5 z-40 w-52 bg-white rounded-xl border border-black/8 shadow-[0_6px_24px_rgba(0,0,0,0.1)] p-2 text-[13px] text-[#1b1b1f]">
              {moreItems.map((item) => (
                <div key={item.label}>
                  {item.divider && <div className="my-1.5 h-px bg-[#ececf2]" />}
                  <button
                    type="button"
                    disabled={item.disabled}
                    aria-pressed={item.active}
                    onClick={() => {
                      item.onClick()
                      setMoreOpen(false)
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg transition-colors cursor-pointer text-left ${
                      item.danger
                        ? 'text-[#e03131] hover:bg-[#fff5f5]'
                        : item.active
                          ? 'bg-[#e0dfff] text-[#030064]'
                          : 'hover:bg-[#f3f3f8] disabled:opacity-40 disabled:pointer-events-none'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <item.Icon size={16} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.shortcut && (
                      <span
                        className={`text-sm font-medium ${
                          item.active ? 'text-[#5b57d1]' : 'text-[#868e96]'
                        }`}
                      >
                        {item.shortcut}
                      </span>
                    )}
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
