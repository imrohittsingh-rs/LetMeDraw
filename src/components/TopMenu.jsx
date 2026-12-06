import { useEffect, useRef, useState } from 'react'
import { DownloadIcon, GridIcon, MenuIcon, TrashIcon } from './CanvasIcons'
import TooltipBadge from './ToolTip'

export function TopMenu({
  showGrid,
  onToggleGrid,
  onExportPng,
  onResetView,
  onClearCanvas,
}) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  // close the menu when clicked outside of it
  useEffect(() => {
    if (!open) return
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', handleOutside)
    return () => window.removeEventListener('pointerdown', handleOutside)
  }, [open])

  return (
    <div ref={menuRef} className="fixed top-3 left-3 sm:top-4 sm:left-4 z-30">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open menu"
        aria-expanded={open}
        className="group relative w-9 h-9 rounded-lg bg-[#ececf4]/90 hover:bg-[#e3e3ee] text-[#1b1b1f] flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors cursor-pointer"
      >
        <MenuIcon size={17} aria-hidden="true" />
        {!open && <TooltipBadge label="Menu" />}
      </button>

      {open && (
        <div
          role="menu"
          className="mt-2 w-52 bg-white rounded-xl border border-black/8 shadow-[0_6px_20px_rgba(0,0,0,0.09)] p-1.5 text-xs text-[#1b1b1f]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onExportPng()
              setOpen(false)
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#f3f3f8] transition-colors cursor-pointer text-left"
          >
            <DownloadIcon size={15} aria-hidden="true" />
            <span>Export image (PNG)</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleGrid()
              setOpen(false)
            }}
            className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#f3f3f8] transition-colors cursor-pointer text-left"
          >
            <span className="flex items-center gap-2.5">
              <GridIcon size={15} aria-hidden="true" />
              <span>Show grid</span>
            </span>
            <span className="text-[11px] text-[#6b7280]">
              {showGrid ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onResetView()
              setOpen(false)
            }}
            className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#f3f3f8] transition-colors cursor-pointer text-left"
          >
            <span className="pl-[23px]">Reset canvas view</span>
          </button>

          <div className="my-1 h-px bg-[#ececf2]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClearCanvas()
              setOpen(false)
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#e03131] hover:bg-[#fff5f5] transition-colors cursor-pointer text-left"
          >
            <TrashIcon size={15} aria-hidden="true" />
            <span>Reset the canvas</span>
          </button>
        </div>
      )}
    </div>
  )
}
