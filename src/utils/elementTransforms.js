import { MIN_NOTE_HEIGHT, MIN_NOTE_WIDTH } from '../constants/canvasDefaults'
import { normalizeRect, rotatePoint, toLocalPoint } from './geometry'
import { measureTextBox } from './textUtils'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatShortDate(date = new Date()) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function createShapeDraft(tool, wx, wy, styleProps) {
  const base = {
    id: crypto.randomUUID(),
    type: tool,
    x: wx,
    y: wy,
    width: 0,
    height: 0,
    angle: 0,
    seed: Math.floor(Math.random() * 100000),
    ...styleProps,
  }

  if (tool === 'note') {
    return {
      ...base,
      text: '',
      dateLabel: formatShortDate(),
      backgroundColor: '#fde272',
      strokeColor: '#1e1e1e',
    }
  }

  if (tool === 'pen') {
    return { ...base, points: [{ x: wx, y: wy }] }
  }

  return base
}

export function moveElementBy(orig, dx, dy) {
  if (orig.type === 'pen' && orig.points) {
    return {
      ...orig,
      points: orig.points.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })),
    }
  }
  return { ...orig, x: orig.x + dx, y: orig.y + dy }
}

export function rotateElementTo({ initialAngle, startPointerAngle, cx, cy }, wx, wy, shiftKey) {
  const currentAngle = Math.atan2(wy - cy, wx - cx)
  let nextAngle = initialAngle + (currentAngle - startPointerAngle)
  if (shiftKey) {
    const snap = Math.PI / 12 // 15-degree increments
    nextAngle = Math.round(nextAngle / snap) * snap
  }
  return nextAngle
}

function repositionForRotation(initialBounds, newLocalX, newLocalY, newW, newH, angle) {
  if (!angle) return { x: newLocalX, y: newLocalY }
  const initCx = initialBounds.x + initialBounds.width / 2
  const initCy = initialBounds.y + initialBounds.height / 2
  const newLocalCx = newLocalX + newW / 2
  const newLocalCy = newLocalY + newH / 2
  const worldCenter = rotatePoint(newLocalCx, newLocalCy, initCx, initCy, angle)
  return {
    x: worldCenter.x - newW / 2,
    y: worldCenter.y - newH / 2,
  }
}

export function resizeElementTo({ initialBounds, handle, initialEl }, wx, wy) {
  const angle = initialEl.angle || 0
  const local = toLocalPoint(initialEl, wx, wy)

  if (initialEl.type === 'text') {
    const initW = Math.max(1, initialBounds.width)
    const initH = Math.max(1, initialBounds.height)
    const initFontSize = initialEl.fontSize || 20

    const hasX = handle.includes('e') || handle.includes('w')
    const hasY = handle.includes('n') || handle.includes('s')

    const newW = handle.includes('e')
      ? Math.max(12, local.x - initialBounds.x)
      : handle.includes('w')
        ? Math.max(12, initialBounds.x + initW - local.x)
        : initW
    const newH = handle.includes('s')
      ? Math.max(12, local.y - initialBounds.y)
      : handle.includes('n')
        ? Math.max(12, initialBounds.y + initH - local.y)
        : initH

    const scale =
      hasX && hasY
        ? Math.max(newW / initW, newH / initH)
        : hasX
          ? newW / initW
          : newH / initH

    const nextFontSize = Math.max(8, Math.min(240, Math.round(initFontSize * scale)))
    const measured = measureTextBox(initialEl.text || '', {
      ...initialEl,
      fontSize: nextFontSize,
    })

    const localX = handle.includes('w')
      ? initialBounds.x + initW - measured.width
      : initialBounds.x
    const localY = handle.includes('n')
      ? initialBounds.y + initH - measured.height
      : initialBounds.y
    const pos = repositionForRotation(
      initialBounds,
      localX,
      localY,
      measured.width,
      measured.height,
      angle,
    )

    return {
      ...initialEl,
      x: pos.x,
      y: pos.y,
      width: measured.width,
      height: measured.height,
      fontSize: nextFontSize,
    }
  }

  const minWidth = initialEl.type === 'note' ? MIN_NOTE_WIDTH : 8
  const minHeight = initialEl.type === 'note' ? MIN_NOTE_HEIGHT : 8
  let { x, y, width, height } = initialBounds

  if (handle.includes('e')) width = Math.max(minWidth, local.x - x)
  if (handle.includes('s')) height = Math.max(minHeight, local.y - y)
  if (handle.includes('w')) {
    const right = x + width
    x = Math.min(local.x, right - minWidth)
    width = right - x
  }
  if (handle.includes('n')) {
    const bottom = y + height
    y = Math.min(local.y, bottom - minHeight)
    height = bottom - y
  }

  const pos = repositionForRotation(initialBounds, x, y, width, height, angle)

  if (initialEl.type === 'line' || initialEl.type === 'arrow') {
    const flipX = initialEl.width < 0
    const flipY = initialEl.height < 0
    return {
      ...initialEl,
      x: flipX ? pos.x + width : pos.x,
      y: flipY ? pos.y + height : pos.y,
      width: flipX ? -width : width,
      height: flipY ? -height : height,
    }
  }

  return { ...initialEl, x: pos.x, y: pos.y, width, height }
}

export function updateDrawDraft(draft, startX, startY, wx, wy, shiftKey) {
  if (draft.type === 'pen') {
    return { ...draft, points: [...draft.points, { x: wx, y: wy }] }
  }

  let dx = wx - startX
  let dy = wy - startY

  if (shiftKey) {
    if (
      draft.type === 'rectangle' ||
      draft.type === 'diamond' ||
      draft.type === 'triangle' ||
      draft.type === 'circle'
    ) {
      const size = Math.max(Math.abs(dx), Math.abs(dy))
      dx = (dx < 0 ? -1 : 1) * size
      dy = (dy < 0 ? -1 : 1) * size
    } else if (draft.type === 'line' || draft.type === 'arrow') {
      const len = Math.hypot(dx, dy)
      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
      dx = Math.cos(angle) * len
      dy = Math.sin(angle) * len
    }
  }

  return { ...draft, width: dx, height: dy }
}

export function finalizeNoteDraft(finished) {
  const isClick = Math.abs(finished.width) < 16 && Math.abs(finished.height) < 16
  const normalized = isClick
    ? { x: finished.x - 110, y: finished.y - 110, width: 220, height: 220 }
    : normalizeRect(finished.x, finished.y, finished.width, finished.height)

  return {
    ...finished,
    x: normalized.x,
    y: normalized.y,
    width: Math.max(MIN_NOTE_WIDTH, normalized.width),
    height: Math.max(MIN_NOTE_HEIGHT, normalized.height),
  }
}
