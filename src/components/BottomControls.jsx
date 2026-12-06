import { MinusIcon, PlusIcon, RedoIcon, UndoIcon } from './CanvasIcons'
import TooltipBadge from './ToolTip'

export function BottomControls({
  canUndo,
  canRedo,
  zoom,
  showProperties,
  mobilePanelOpen,
  onUndo,
  onRedo,
  onZoomBy,
  onResetView,
  onToggleMobilePanel,
}) {
  return (
    <>
      <div className="fixed bottom-4 left-4 z-30 flex items-center gap-2">
        <div className="flex items-center gap-0.5 bg-[#ececf4]/90 rounded-lg p-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <button
            type="button"
            id="undo"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            className="group relative w-8 h-8 rounded-md flex items-center justify-center text-[#1b1b1f] hover:bg-white/70 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <UndoIcon size={15} aria-hidden="true" />
            <TooltipBadge label="Undo (Ctrl+Z)" position="top" align="left" />
          </button>
          <button
            type="button"
            id="redo"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            className="group relative w-8 h-8 rounded-md flex items-center justify-center text-[#1b1b1f] hover:bg-white/70 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RedoIcon size={15} aria-hidden="true" />
            <TooltipBadge label="Redo (Ctrl+Y)" position="top" />
          </button>
        </div>

        <div className="flex items-center gap-0.5 bg-[#ececf4]/90 rounded-lg p-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <button
            type="button"
            onClick={() => onZoomBy(-0.1)}
            disabled={zoom <= 0.25}
            aria-label="Zoom out"
            className="group relative w-8 h-8 rounded-md flex items-center justify-center text-[#1b1b1f] hover:bg-white/70 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <MinusIcon size={14} aria-hidden="true" />
            <TooltipBadge label="Zoom out (Ctrl+-)" position="top" />
          </button>

          <button
            type="button"
            onClick={onResetView}
            aria-label="Reset zoom"
            className="group relative h-8 px-2 rounded-md hover:bg-white/70 text-xs font-medium text-[#1b1b1f] tabular-nums flex items-center justify-center transition-colors cursor-pointer"
          >
            <span>{Math.round(zoom * 100)}%</span>
            <TooltipBadge label="Reset zoom (Ctrl+0)" position="top" />
          </button>

          <button
            type="button"
            onClick={() => onZoomBy(0.1)}
            disabled={zoom >= 4}
            aria-label="Zoom in"
            className="group relative w-8 h-8 rounded-md flex items-center justify-center text-[#1b1b1f] hover:bg-white/70 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <PlusIcon size={14} aria-hidden="true" />
            <TooltipBadge label="Zoom in (Ctrl++)" position="top" />
          </button>
        </div>
      </div>

      {showProperties && (
        <button
          type="button"
          onClick={onToggleMobilePanel}
          className="sm:hidden fixed bottom-4 right-4 z-30 h-9 px-3 rounded-lg bg-[#ececf4]/95 border border-black/8 text-xs font-medium text-[#1b1b1f] shadow-[0_1px_3px_rgba(0,0,0,0.08)] cursor-pointer"
        >
          {mobilePanelOpen ? 'Hide style' : 'Style'}
        </button>
      )}
    </>
  )
}
