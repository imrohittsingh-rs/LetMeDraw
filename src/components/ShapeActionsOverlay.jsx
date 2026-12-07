import { getElementBounds, rotatePoint } from '../utils/geometry'
import { CopyIcon, TrashIcon } from './CanvasIcons'
import TooltipBadge from './ToolTip'

const ACTION_BAR_HEIGHT = 40
const ACTION_BAR_HALF_WIDTH = 38

function getScreenSelectionBox(el, pan, zoom) {
  const bounds = getElementBounds(el)
  const pad = 6
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2

  let minX = sx
  let maxX = sx + sw
  let minY = sy
  let maxY = sy + sh

  if (el.angle) {
    const cx = bounds.x + bounds.width / 2
    const cy = bounds.y + bounds.height / 2
    const corners = [
      rotatePoint(sx, sy, cx, cy, el.angle),
      rotatePoint(sx + sw, sy, cx, cy, el.angle),
      rotatePoint(sx + sw, sy + sh, cx, cy, el.angle),
      rotatePoint(sx, sy + sh, cx, cy, el.angle),
    ]
    minX = Math.min(...corners.map((c) => c.x))
    maxX = Math.max(...corners.map((c) => c.x))
    minY = Math.min(...corners.map((c) => c.y))
    maxY = Math.max(...corners.map((c) => c.y))
  }

  return {
    minX: minX * zoom + pan.x,
    maxX: maxX * zoom + pan.x,
    minY: minY * zoom + pan.y,
    maxY: maxY * zoom + pan.y,
  }
}

export function ShapeActionsOverlay({
  element,
  pan,
  zoom,
  viewport,
  onDuplicateSelected,
  onDeleteSelected,
}) {
  if (!element || !viewport.width || !viewport.height) return null

  const box = getScreenSelectionBox(element, pan, zoom)
  if (
    box.maxX < 0 ||
    box.minX > viewport.width ||
    box.maxY < 0 ||
    box.minY > viewport.height
  ) {
    return null
  }

  const isDesktop = viewport.width >= 640
  const topSafe = 74
  const bottomSafe = isDesktop ? viewport.height - 62 : viewport.height - 118
  const isElbowArrow = element.type === 'arrow' && element.arrowType === 'elbow'

  const belowTop = box.maxY + 10
  const aboveTop = box.minY - (isElbowArrow ? 10 : 34) - ACTION_BAR_HEIGHT

  let top = belowTop
  let tooltipPosition = 'bottom'

  if (belowTop + ACTION_BAR_HEIGHT > bottomSafe) {
    if (aboveTop >= topSafe) {
      top = aboveTop
      tooltipPosition = 'top'
    } else {
      top = Math.max(topSafe, Math.min(bottomSafe - ACTION_BAR_HEIGHT, belowTop))
    }
  }

  const rawCenterX = (box.minX + box.maxX) / 2
  const minCenterX = ACTION_BAR_HALF_WIDTH + 12
  const maxCenterX = Math.max(minCenterX, viewport.width - ACTION_BAR_HALF_WIDTH - 12)
  const centerX = Math.min(maxCenterX, Math.max(minCenterX, rawCenterX))

  return (
    <div
      role="toolbar"
      aria-label="Selected shape actions"
      onPointerDown={(e) => e.stopPropagation()}
      style={{ left: `${centerX}px`, top: `${top}px` }}
      className="fixed z-10 -translate-x-1/2 flex items-center gap-1 bg-white rounded-xl border border-black/8 shadow-[0_2px_10px_rgba(0,0,0,0.08),0_0_1px_rgba(0,0,0,0.06)] p-1"
    >
      <button
        type="button"
        aria-label="Duplicate selected"
        onClick={onDuplicateSelected}
        className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#ececf4] flex items-center justify-center transition-colors cursor-pointer"
      >
        <CopyIcon size={15} aria-hidden="true" />
        <TooltipBadge label="Duplicate (Ctrl+D)" position={tooltipPosition} />
      </button>
      <button
        type="button"
        aria-label="Delete selected"
        onClick={onDeleteSelected}
        className="group relative w-8 h-8 rounded-lg bg-[#f6f6f9] text-[#1b1b1f] hover:bg-[#fff5f5] hover:text-[#e03131] flex items-center justify-center transition-colors cursor-pointer"
      >
        <TrashIcon size={15} aria-hidden="true" />
        <TooltipBadge label="Delete (Del)" position={tooltipPosition} />
      </button>
    </div>
  )
}
