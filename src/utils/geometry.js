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

export function hitTestResizeHandle(el, wx, wy) {
  if (!el || el.type === 'pen') return null
  const bounds = getElementBounds(el)
  const pad = 6
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2
  const handles = [
    { id: 'nw', x: sx, y: sy },
    { id: 'ne', x: sx + sw, y: sy },
    { id: 'se', x: sx + sw, y: sy + sh },
    { id: 'sw', x: sx, y: sy + sh },
  ]

  for (const h of handles) {
    if (Math.abs(wx - h.x) <= 8 && Math.abs(wy - h.y) <= 8) {
      return h.id
    }
  }

  const edgeTol = 5
  if (wx >= sx && wx <= sx + sw) {
    if (Math.abs(wy - sy) <= edgeTol) return 'n'
    if (Math.abs(wy - (sy + sh)) <= edgeTol) return 's'
  }
  if (wy >= sy && wy <= sy + sh) {
    if (Math.abs(wx - sx) <= edgeTol) return 'w'
    if (Math.abs(wx - (sx + sw)) <= edgeTol) return 'e'
  }

  return null
}

export function hitTestElement(el, wx, wy) {
  const tolerance = Math.max(8, (el.strokeWidth || 3) + 5)

  if (el.type === 'line' || el.type === 'arrow') {
    const dist = pointToSegmentDist(
      wx,
      wy,
      el.x,
      el.y,
      el.x + el.width,
      el.y + el.height,
    )
    return dist <= tolerance
  }

  if (el.type === 'pen' && el.points?.length) {
    if (el.points.length === 1) {
      return Math.hypot(wx - el.points[0].x, wy - el.points[0].y) <= tolerance
    }
    for (let i = 0; i < el.points.length - 1; i++) {
      const dist = pointToSegmentDist(
        wx,
        wy,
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
    wx >= bounds.x - tolerance &&
    wx <= bounds.x + bounds.width + tolerance &&
    wy >= bounds.y - tolerance &&
    wy <= bounds.y + bounds.height + tolerance
  )
}
