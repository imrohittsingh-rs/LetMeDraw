export function normalizeRect(x, y, width, height) {
  return {
    x: width < 0 ? x + width : x,
    y: height < 0 ? y + height : y,
    width: Math.abs(width),
    height: Math.abs(height),
  }
}

function quadBezierExtrema(p0, cp, p2) {
  const denom = p0 - 2 * cp + p2
  if (Math.abs(denom) < 1e-6) return []
  const t = (p0 - cp) / denom
  if (t <= 0 || t >= 1) return []
  const mt = 1 - t
  return [mt * mt * p0 + 2 * mt * t * cp + t * t * p2]
}

function boundsFromCoords(xs, ys) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let i = 0; i < xs.length; i++) {
    if (xs[i] < minX) minX = xs[i]
    if (xs[i] > maxX) maxX = xs[i]
  }
  for (let i = 0; i < ys.length; i++) {
    if (ys[i] < minY) minY = ys[i]
    if (ys[i] > maxY) maxY = ys[i]
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  }
}

export function getSharpArrowBendPoint(el) {
  const mx = el.x + el.width / 2
  const my = el.y + el.height / 2
  return {
    x: mx + (el.bendOffset?.x ?? 0),
    y: my + (el.bendOffset?.y ?? 0),
  }
}

export function getElementBounds(el) {
  if (el.type === 'pen' && el.points?.length) {
    return boundsFromCoords(
      el.points.map((pt) => pt.x),
      el.points.map((pt) => pt.y),
    )
  }

  if (el.type === 'arrow') {
    const x1 = el.x
    const y1 = el.y
    const x2 = el.x + el.width
    const y2 = el.y + el.height

    if ((!el.arrowType || el.arrowType === 'sharp') && el.bendOffset) {
      const bend = getSharpArrowBendPoint(el)
      return boundsFromCoords([x1, x2, bend.x], [y1, y2, bend.y])
    }

    if (el.arrowType === 'elbow') {
      const pts = getElbowArrowPoints(el)
      return boundsFromCoords(
        pts.map((p) => p.x),
        pts.map((p) => p.y),
      )
    }

    if (el.arrowType === 'curved') {
      const { cpx, cpy } = getCurvedArrowControl(el)
      return boundsFromCoords(
        [x1, x2, ...quadBezierExtrema(x1, cpx, x2)],
        [y1, y2, ...quadBezierExtrema(y1, cpy, y2)],
      )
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

export const ROTATE_HANDLE_OFFSET = 22

export function hitTestResizeHandle(el, wx, wy, zoom = 1) {
  if (!el) return null
  const invZoom = 1 / Math.max(0.25, zoom)
  const bounds = getElementBounds(el)
  const pad = 6 * invZoom
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2
  const local = toLocalPoint(el, wx, wy)

  const isElbowArrow = el.type === 'arrow' && el.arrowType === 'elbow'

  for (const h of getArrowHandles(el)) {
    const tol = (h.id === 'arrow-start' || h.id === 'arrow-end' ? 5.5 : 8) * invZoom
    if (Math.hypot(local.x - h.x, local.y - h.y) <= tol) {
      return h.id
    }
  }

  if (isElbowArrow) return null

  const rotX = sx + sw / 2
  const rotY = sy - ROTATE_HANDLE_OFFSET * invZoom
  if (Math.hypot(local.x - rotX, local.y - rotY) <= 13 * invZoom) {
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
    if (Math.hypot(local.x - h.x, local.y - h.y) <= 10 * invZoom) {
      return h.id
    }
  }

  const edgeTol = 5 * invZoom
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

export function getCurvedArrowControl(elOrX1, y1, x2, y2) {
  let x1 = elOrX1
  let curveOffset = null
  if (typeof elOrX1 === 'object' && elOrX1 !== null) {
    x1 = elOrX1.x
    y1 = elOrX1.y
    x2 = elOrX1.x + elOrX1.width
    y2 = elOrX1.y + elOrX1.height
    curveOffset = elOrX1.curveOffset ?? null
  }
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  if (curveOffset) {
    return {
      cpx: mx + curveOffset.x,
      cpy: my + curveOffset.y,
    }
  }
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const offset = Math.min(80, Math.max(16, len * 0.2))
  return {
    cpx: mx - (dy / len) * offset,
    cpy: my + (dx / len) * offset,
  }
}

export function isElbowHorizontal(el) {
  if (!el) return true
  if (el.elbowAxis) return el.elbowAxis === 'h'
  return Math.abs(el.width) >= Math.abs(el.height)
}

export function getArrowHandles(el) {
  if (!el || el.type !== 'arrow') return []
  const x1 = el.x
  const y1 = el.y
  const x2 = el.x + el.width
  const y2 = el.y + el.height

  const endpoints = [
    { id: 'arrow-start', kind: 'endpoint', x: x1, y: y1 },
    { id: 'arrow-end', kind: 'endpoint-active', x: x2, y: y2 },
  ]

  if (el.arrowType === 'elbow') {
    const pts = getElbowArrowPoints(el)
    return [
      ...endpoints,
      { id: 'elbow-start', kind: 'midpoint', x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      { id: 'curve', kind: 'midpoint', x: (pts[1].x + pts[2].x) / 2, y: (pts[1].y + pts[2].y) / 2 },
      { id: 'elbow-end', kind: 'midpoint', x: (pts[2].x + pts[3].x) / 2, y: (pts[2].y + pts[3].y) / 2 },
    ]
  }
  if (el.arrowType === 'curved') {
    const { cpx, cpy } = getCurvedArrowControl(el)
    return [
      ...endpoints,
      {
        id: 'curve',
        kind: 'midpoint',
        x: 0.25 * x1 + 0.5 * cpx + 0.25 * x2,
        y: 0.25 * y1 + 0.5 * cpy + 0.25 * y2,
      },
    ]
  }
  const bend = getSharpArrowBendPoint(el)
  return [
    ...endpoints,
    { id: 'curve', kind: 'midpoint', x: bend.x, y: bend.y },
  ]
}

export function getElbowArrowPoints(elOrX1, y1, x2, y2) {
  let x1 = elOrX1
  let elbowOffset = 0
  let horizontal = true
  if (typeof elOrX1 === 'object' && elOrX1 !== null) {
    x1 = elOrX1.x
    y1 = elOrX1.y
    x2 = elOrX1.x + elOrX1.width
    y2 = elOrX1.y + elOrX1.height
    elbowOffset = elOrX1.elbowOffset ?? 0
    horizontal = isElbowHorizontal(elOrX1)
  } else {
    horizontal = Math.abs(x2 - x1) >= Math.abs(y2 - y1)
  }
  if (horizontal) {
    const midX = (x1 + x2) / 2 + elbowOffset
    return [
      { x: x1, y: y1 },
      { x: midX, y: y1 },
      { x: midX, y: y2 },
      { x: x2, y: y2 },
    ]
  }
  const midY = (y1 + y2) / 2 + elbowOffset
  return [
    { x: x1, y: y1 },
    { x: x1, y: midY },
    { x: x2, y: midY },
    { x: x2, y: y2 },
  ]
}

export function hitTestElement(el, wx, wy) {
  const tolerance = Math.max(8, (el.strokeWidth || 3) + 5)
  const local = toLocalPoint(el, wx, wy)

  if (el.type === 'line' || el.type === 'arrow') {
    const x1 = el.x
    const y1 = el.y
    const x2 = el.x + el.width
    const y2 = el.y + el.height

    if (el.type === 'arrow' && el.arrowType === 'elbow') {
      const pts = getElbowArrowPoints(el)
      for (let i = 0; i < pts.length - 1; i++) {
        if (
          pointToSegmentDist(
            local.x,
            local.y,
            pts[i].x,
            pts[i].y,
            pts[i + 1].x,
            pts[i + 1].y,
          ) <= tolerance
        ) {
          return true
        }
      }
      return false
    }

    if (el.type === 'arrow' && el.arrowType === 'curved') {
      const { cpx, cpy } = getCurvedArrowControl(el)
      const steps = 12
      let px = x1
      let py = y1
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const mt = 1 - t
        const nx = mt * mt * x1 + 2 * mt * t * cpx + t * t * x2
        const ny = mt * mt * y1 + 2 * mt * t * cpy + t * t * y2
        if (pointToSegmentDist(local.x, local.y, px, py, nx, ny) <= tolerance) {
          return true
        }
        px = nx
        py = ny
      }
      return false
    }

    if (el.type === 'arrow' && (!el.arrowType || el.arrowType === 'sharp') && el.bendOffset) {
      const bend = getSharpArrowBendPoint(el)
      return (
        pointToSegmentDist(local.x, local.y, x1, y1, bend.x, bend.y) <= tolerance ||
        pointToSegmentDist(local.x, local.y, bend.x, bend.y, x2, y2) <= tolerance
      )
    }

    const dist = pointToSegmentDist(local.x, local.y, x1, y1, x2, y2)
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
