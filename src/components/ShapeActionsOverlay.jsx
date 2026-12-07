import { rotatePoint } from '../utils/geometry'
import { CopyIcon, TrashIcon } from './CanvasIcons'
import TooltipBadge from './ToolTip'

const ACTION_BAR_HEIGHT = 40
const ACTION_BAR_HALF_WIDTH = 38
const ROTATE_CLEARANCE = 18

function getScreenSelectionBox(bounds, angle, pan, zoom) {
  const pad = 6 / Math.max(0.25, zoom)
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2

  let minX = sx
  let maxX = sx + sw
  let minY = sy
  let maxY = sy + sh

  if (angle) {
    const cx = bounds.x + bounds.width / 2
    const cy = bounds.y + bounds.height / 2
    const corners = [
      rotatePoint(sx, sy, cx, cy, angle),
      rotatePoint(sx + sw, sy, cx, cy, angle),
      rotatePoint(sx + sw, sy + sh, cx, cy, angle),
      rotatePoint(sx, sy + sh, cx, cy, angle),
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

function overlapsRotateHandle(cx, top, rotateHandlePos) {
  if (!rotateHandlePos) return false
  return (
    Math.abs(cx - rotateHandlePos.x) < ACTION_BAR_HALF_WIDTH + ROTATE_CLEARANCE &&
    top < rotateHandlePos.y + ROTATE_CLEARANCE &&
    top + ACTION_BAR_HEIGHT > rotateHandlePos.y - ROTATE_CLEARANCE
  )
}

export function ShapeActionsOverlay({
  selectionBounds,
  selectionAngle = 0,
  pan,
  zoom,
  viewport,
  rotateHandlePos,
  onDuplicateSelected,
  onDeleteSelected,
}) {
  if (!selectionBounds || !viewport.width || !viewport.height) return null

  const box = getScreenSelectionBox(selectionBounds, selectionAngle, pan, zoom)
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

  const rawCenterX = (box.minX + box.maxX) / 2
  const minCenterX = ACTION_BAR_HALF_WIDTH + 12
  const maxCenterX = Math.max(minCenterX, viewport.width - ACTION_BAR_HALF_WIDTH - 12)
  let centerX = Math.min(maxCenterX, Math.max(minCenterX, rawCenterX))

  const belowTop = box.maxY + 12
  const rotateIsOnTop =
    rotateHandlePos && rotateHandlePos.y < (box.minY + box.maxY) / 2
  const aboveBaseY = rotateIsOnTop
    ? Math.min(box.minY - 12, rotateHandlePos.y - ROTATE_CLEARANCE)
    : box.minY - 12
  const aboveTop = aboveBaseY - ACTION_BAR_HEIGHT

  let top = belowTop
  let tooltipPosition = 'bottom'

  const belowFits =
    belowTop + ACTION_BAR_HEIGHT <= bottomSafe &&
    !overlapsRotateHandle(centerX, belowTop, rotateHandlePos)
  const aboveFits =
    aboveTop >= topSafe &&
    !overlapsRotateHandle(centerX, aboveTop, rotateHandlePos)

  if (!belowFits) {
    if (aboveFits) {
      top = aboveTop
      tooltipPosition = 'top'
    } else {
      top = Math.max(topSafe, Math.min(bottomSafe - ACTION_BAR_HEIGHT, belowTop))
      if (overlapsRotateHandle(centerX, top, rotateHandlePos)) {
        const pushedUp = rotateHandlePos.y - ROTATE_CLEARANCE - ACTION_BAR_HEIGHT
        const pushedDown = rotateHandlePos.y + ROTATE_CLEARANCE
        if (pushedUp >= topSafe) {
          top = pushedUp
          tooltipPosition = 'top'
        } else if (pushedDown + ACTION_BAR_HEIGHT <= bottomSafe) {
          top = pushedDown
        } else {
          const rightCenter =
            rotateHandlePos.x + ROTATE_CLEARANCE + ACTION_BAR_HALF_WIDTH
          const leftCenter =
            rotateHandlePos.x - ROTATE_CLEARANCE - ACTION_BAR_HALF_WIDTH
          centerX = rightCenter <= maxCenterX ? rightCenter : Math.max(minCenterX, leftCenter)
        }
      }
    }
  }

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
