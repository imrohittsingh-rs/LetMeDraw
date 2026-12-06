import { useEffect, useRef, useState } from 'react'
import { TOP_TOOLS } from '../constants/canvasDefaults'
import {
  CopyIcon,
  ImageIcon,
  LaserIcon,
  MoreVerticalIcon,
  ToolIcon,
  TrashIcon,
} from './CanvasIcons'
import TooltipBadge from './ToolTip'

export function TopToolbar({
  activeTool,
  hasSelection,
  onSelectTool,
  onInsertImage,
  onDuplicateSelected,
  onDeleteSelected,
  onClearCanvas,
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef(null)

  useEffect(() => {
    if (!moreOpen) return
    const handleOutside = (event) => {
      if (moreRef.current && !moreRef.current.contains(event.target)) {
        setMoreOpen(false)
      }
    }
    window.addEventListener('pointerdown', handleOutside)
    return () => window.removeEventListener('pointerdown', handleOutside)
  }, [moreOpen])

  return (
    <div className="hidden sm:block fixed top-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-5.5rem)]">
      <div className="flex items-center gap-0.5 bg-white rounded-xl border border-black/6 shadow-[0_1px_6px_rgba(0,0,0,0.08),0_0_1px_rgba(0,0,0,0.06)] px-1.5 py-1 overflow-x-auto sm:overflow-visible">
        {TOP_TOOLS.map((tool) => {
          const isActive = activeTool === tool.id
          return (
            <button
              key={tool.id}
              type="button"
              data-tool={tool.id}
              aria-pressed={isActive}
              aria-label={`${tool.label} (${tool.shortcut})`}
              onClick={() => onSelectTool(tool.id)}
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
            aria-label={activeTool === 'laser' ? 'Laser pointer (More options)' : 'More options'}
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`group relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              activeTool === 'laser'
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
            ) : (
              <MoreVerticalIcon size={16} aria-hidden="true" />
            )}
            {!moreOpen && (
              <TooltipBadge
                label={activeTool === 'laser' ? 'Laser pointer (U)' : 'More options'}
                align="right"
              />
            )}
          </button>

          {moreOpen && (
            <div className="fixed top-16 right-4 sm:right-auto sm:left-1/2 sm:translate-x-48 z-40 w-56 bg-white rounded-xl border border-black/8 shadow-[0_6px_20px_rgba(0,0,0,0.09)] p-1.5 text-xs text-[#1b1b1f]">
              <button
                type="button"
                onClick={() => {
                  onInsertImage()
                  setMoreOpen(false)
                }}
                className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#f3f3f8] transition-colors cursor-pointer text-left"
              >
                <span className="flex items-center gap-2.5">
                  <ImageIcon size={15} aria-hidden="true" />
                  <span>Insert image</span>
                </span>
                <span className="text-[10px] text-[#868e96] font-medium">
                  Shift+I
                </span>
              </button>

              <button
                type="button"
                aria-pressed={activeTool === 'laser'}
                onClick={() => {
                  onSelectTool('laser')
                  setMoreOpen(false)
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg transition-colors cursor-pointer text-left ${
                  activeTool === 'laser'
                    ? 'bg-[#e0dfff] text-[#030064]'
                    : 'hover:bg-[#f3f3f8]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <LaserIcon size={15} aria-hidden="true" />
                  <span>Laser pointer</span>
                </span>
                <span
                  className={`text-[10px] font-medium ${
                    activeTool === 'laser' ? 'text-[#5b57d1]' : 'text-[#868e96]'
                  }`}
                >
                  U
                </span>
              </button>

              <div className="my-1 h-px bg-[#ececf2]" />

              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => {
                  onDuplicateSelected()
                  setMoreOpen(false)
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#f3f3f8] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer text-left"
              >
                <CopyIcon size={15} aria-hidden="true" />
                <span>Duplicate selected</span>
              </button>

              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => {
                  onDeleteSelected()
                  setMoreOpen(false)
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#f3f3f8] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer text-left"
              >
                <TrashIcon size={15} aria-hidden="true" />
                <span>Delete selected</span>
              </button>

              <div className="my-1 h-px bg-[#ececf2]" />

              <button
                type="button"
                onClick={() => {
                  onClearCanvas()
                  setMoreOpen(false)
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#e03131] hover:bg-[#fff5f5] transition-colors cursor-pointer text-left"
              >
                <TrashIcon size={15} aria-hidden="true" />
                <span>Clear canvas</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
