export function normalizeRect(x, y, width, height) {
  return {
    x: width < 0 ? x + width : x,
    y: height < 0 ? y + height : y,
    width: Math.abs(width),
    height: Math.abs(height),
  }
}

export function getElementBounds(el) {
  if (el.type === 'pen' && el.points?.length) {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const pt of el.points) {
      if (pt.x < minX) minX = pt.x
      if (pt.y < minY) minY = pt.y
      if (pt.x > maxX) maxX = pt.x
      if (pt.y > maxY) maxY = pt.y
    }
    return {
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    }
  }

  return normalizeRect(el.x, el.y, el.width, el.height)
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - x1, py - y1)
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

export function rotatePoint(px, py, cx, cy, angle) {
  if (!angle) return { x: px, y: py }
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = px - cx
  const dy = py - cy
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  }
}

export function getElementCenter(el) {
  const bounds = getElementBounds(el)
  return {
    cx: bounds.x + bounds.width / 2,
    cy: bounds.y + bounds.height / 2,
    bounds,
  }
}

export function toLocalPoint(el, wx, wy) {
  if (!el?.angle) return { x: wx, y: wy }
  const { cx, cy } = getElementCenter(el)
  return rotatePoint(wx, wy, cx, cy, -el.angle)
}

export const ROTATE_HANDLE_OFFSET = 20

export function hitTestResizeHandle(el, wx, wy) {
  if (!el) return null
  const bounds = getElementBounds(el)
  const pad = 6
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2
  const local = toLocalPoint(el, wx, wy)

  const rotX = sx + sw / 2
  const rotY = sy - ROTATE_HANDLE_OFFSET
  if (Math.hypot(local.x - rotX, local.y - rotY) <= 9) {
    return 'rotate'
  }

  if (el.type === 'pen') return null

  const handles = [
    { id: 'nw', x: sx, y: sy },
    { id: 'ne', x: sx + sw, y: sy },
    { id: 'se', x: sx + sw, y: sy + sh },
    { id: 'sw', x: sx, y: sy + sh },
  ]

  for (const h of handles) {
    if (Math.abs(local.x - h.x) <= 8 && Math.abs(local.y - h.y) <= 8) {
      return h.id
    }
  }

  const edgeTol = 5
  if (local.x >= sx && local.x <= sx + sw) {
    if (Math.abs(local.y - sy) <= edgeTol) return 'n'
    if (Math.abs(local.y - (sy + sh)) <= edgeTol) return 's'
  }
  if (local.y >= sy && local.y <= sy + sh) {
    if (Math.abs(local.x - sx) <= edgeTol) return 'w'
    if (Math.abs(local.x - (sx + sw)) <= edgeTol) return 'e'
  }

  return null
}

export function hitTestElement(el, wx, wy) {
  const tolerance = Math.max(8, (el.strokeWidth || 3) + 5)
  const local = toLocalPoint(el, wx, wy)

  if (el.type === 'line' || el.type === 'arrow') {
    const dist = pointToSegmentDist(
      local.x,
      local.y,
      el.x,
      el.y,
      el.x + el.width,
      el.y + el.height,
    )
    return dist <= tolerance
  }

  if (el.type === 'pen' && el.points?.length) {
    if (el.points.length === 1) {
      return (
        Math.hypot(local.x - el.points[0].x, local.y - el.points[0].y) <=
        tolerance
      )
    }
    for (let i = 0; i < el.points.length - 1; i++) {
      const dist = pointToSegmentDist(
        local.x,
        local.y,
        el.points[i].x,
        el.points[i].y,
        el.points[i + 1].x,
        el.points[i + 1].y,
      )
      if (dist <= tolerance) return true
    }
    return false
  }

  const bounds = getElementBounds(el)
  return (
    local.x >= bounds.x - tolerance &&
    local.x <= bounds.x + bounds.width + tolerance &&
    local.y >= bounds.y - tolerance &&
    local.y <= bounds.y + bounds.height + tolerance
  )
}
