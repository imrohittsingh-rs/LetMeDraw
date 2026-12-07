// Normalizes a rectangle so width and height are non-negative
export function normalizeRect(x, y, width, height) {
  return {
    x: width < 0 ? x + width : x,
    y: height < 0 ? y + height : y,
    width: Math.abs(width),
    height: Math.abs(height),
  }
}

// Finds the interior 1D extremum of a quadratic Bezier curve if 0 < t < 1
function quadBezierExtrema(p0, cp, p2) {
  const denom = p0 - 2 * cp + p2
  if (Math.abs(denom) < 1e-6) return []
  const t = (p0 - cp) / denom
  if (t <= 0 || t >= 1) return []
  const mt = 1 - t
  return [mt * mt * p0 + 2 * mt * t * cp + t * t * p2]
}

// Computes a minimal bounding rectangle enclosing the given coordinate arrays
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

// Returns the midpoint bend coordinate for a sharp arrow
export function getSharpArrowBendPoint(el) {
  const mx = el.x + el.width / 2
  const my = el.y + el.height / 2
  return {
    x: mx + (el.bendOffset?.x ?? 0),
    y: my + (el.bendOffset?.y ?? 0),
  }
}

// Returns the unrotated local bounding box of an element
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

// Returns the world-space axis-aligned bounding box accounting for rotation
export function getElementAABB(el) {
  const bounds = getElementBounds(el)
  if (!el.angle) return bounds
  const cx = bounds.x + bounds.width / 2
  const cy = bounds.y + bounds.height / 2
  const corners = [
    rotatePoint(bounds.x, bounds.y, cx, cy, el.angle),
    rotatePoint(bounds.x + bounds.width, bounds.y, cx, cy, el.angle),
    rotatePoint(bounds.x + bounds.width, bounds.y + bounds.height, cx, cy, el.angle),
    rotatePoint(bounds.x, bounds.y + bounds.height, cx, cy, el.angle),
  ]
  return boundsFromCoords(
    corners.map((c) => c.x),
    corners.map((c) => c.y),
  )
}

// Computes the combined selection bounds for one or more elements
export function getSelectionBounds(elements) {
  if (!elements || elements.length === 0) return null
  if (elements.length === 1) return getElementBounds(elements[0])
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const el of elements) {
    const b = getElementAABB(el)
    if (b.x < minX) minX = b.x
    if (b.y < minY) minY = b.y
    if (b.x + b.width > maxX) maxX = b.x + b.width
    if (b.y + b.height > maxY) maxY = b.y + b.height
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  }
}

// Returns true if two axis-aligned rectangles overlap
function rectsOverlap(a, b) {
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  )
}

// Returns true if point (px, py) lies inside rect
function pointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.width &&
    py >= rect.y &&
    py <= rect.y + rect.height
  )
}

// Returns true if line segments AB and CD intersect
function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x)
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  )
}

// Returns true if a line segment touches or crosses rect
function segmentIntersectsRect(x1, y1, x2, y2, rect) {
  if (pointInRect(x1, y1, rect) || pointInRect(x2, y2, rect)) return true
  const rx1 = rect.x
  const ry1 = rect.y
  const rx2 = rect.x + rect.width
  const ry2 = rect.y + rect.height
  return (
    segmentsIntersect(x1, y1, x2, y2, rx1, ry1, rx2, ry1) ||
    segmentsIntersect(x1, y1, x2, y2, rx2, ry1, rx2, ry2) ||
    segmentsIntersect(x1, y1, x2, y2, rx2, ry2, rx1, ry2) ||
    segmentsIntersect(x1, y1, x2, y2, rx1, ry2, rx1, ry1)
  )
}

// Checks whether a polyline (transformed by element angle) intersects rect
function polylineIntersectsRect(pts, rect, el) {
  const { cx, cy } = el.angle ? getElementCenter(el) : { cx: 0, cy: 0 }
  const worldPts = el.angle
    ? pts.map((p) => rotatePoint(p.x, p.y, cx, cy, el.angle))
    : pts
  if (worldPts.length === 1) {
    return pointInRect(worldPts[0].x, worldPts[0].y, rect)
  }
  for (let i = 0; i < worldPts.length - 1; i++) {
    if (
      segmentIntersectsRect(
        worldPts[i].x,
        worldPts[i].y,
        worldPts[i + 1].x,
        worldPts[i + 1].y,
        rect,
      )
    ) {
      return true
    }
  }
  return false
}

// Checks whether a rotated rectangular bounds intersects an axis-aligned rect
function rotatedBoxIntersectsRect(bounds, angle, rect) {
  const cx = bounds.x + bounds.width / 2
  const cy = bounds.y + bounds.height / 2
  const boxCorners = [
    rotatePoint(bounds.x, bounds.y, cx, cy, angle),
    rotatePoint(bounds.x + bounds.width, bounds.y, cx, cy, angle),
    rotatePoint(bounds.x + bounds.width, bounds.y + bounds.height, cx, cy, angle),
    rotatePoint(bounds.x, bounds.y + bounds.height, cx, cy, angle),
  ]
  // Check if any corner of the rotated box is inside rect, or any edge intersects rect
  for (let i = 0; i < 4; i++) {
    const a = boxCorners[i]
    const b = boxCorners[(i + 1) % 4]
    if (segmentIntersectsRect(a.x, a.y, b.x, b.y, rect)) return true
  }
  // Check if rect is completely inside the rotated box by testing one rect corner in local space
  const localCorner = rotatePoint(rect.x, rect.y, cx, cy, -angle)
  return pointInRect(localCorner.x, localCorner.y, bounds)
}

// Tests whether an element intersects the marquee selection rectangle
export function elementIntersectsRect(el, rect) {
  if (!rect) return false
  const aabb = getElementAABB(el)
  if (!rectsOverlap(aabb, rect)) return false

  if (el.type === 'pen' && el.points?.length) {
    return polylineIntersectsRect(el.points, rect, el)
  }

  if (el.type === 'line' || el.type === 'arrow') {
    const x1 = el.x
    const y1 = el.y
    const x2 = el.x + el.width
    const y2 = el.y + el.height

    if (el.type === 'arrow' && el.arrowType === 'elbow') {
      return polylineIntersectsRect(getElbowArrowPoints(el), rect, el)
    }
    if (el.type === 'arrow' && el.arrowType === 'curved') {
      const { cpx, cpy } = getCurvedArrowControl(el)
      const pts = []
      const steps = 12
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const mt = 1 - t
        pts.push({
          x: mt * mt * x1 + 2 * mt * t * cpx + t * t * x2,
          y: mt * mt * y1 + 2 * mt * t * cpy + t * t * y2,
        })
      }
      return polylineIntersectsRect(pts, rect, el)
    }
    if (
      el.type === 'arrow' &&
      (!el.arrowType || el.arrowType === 'sharp') &&
      el.bendOffset
    ) {
      const bend = getSharpArrowBendPoint(el)
      return polylineIntersectsRect(
        [{ x: x1, y: y1 }, bend, { x: x2, y: y2 }],
        rect,
        el,
      )
    }
    return polylineIntersectsRect([{ x: x1, y: y1 }, { x: x2, y: y2 }], rect, el)
  }

  if (el.angle) {
    return rotatedBoxIntersectsRect(getElementBounds(el), el.angle, rect)
  }

  return true
}

// Computes shortest distance from point (px, py) to segment (x1,y1)-(x2,y2)
function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - x1, py - y1)
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

// Rotates point (px, py) around center (cx, cy) by angle in radians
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

// Returns the center coordinates and bounds of an element
export function getElementCenter(el) {
  const bounds = getElementBounds(el)
  return {
    cx: bounds.x + bounds.width / 2,
    cy: bounds.y + bounds.height / 2,
    bounds,
  }
}

// Converts a world point into an element's unrotated local space
export function toLocalPoint(el, wx, wy) {
  if (!el?.angle) return { x: wx, y: wy }
  const { cx, cy } = getElementCenter(el)
  return rotatePoint(wx, wy, cx, cy, -el.angle)
}

export const ROTATE_HANDLE_OFFSET = 22

// Hit-tests rotate, corner, and edge handles around a local selection box
function hitTestBoxHandles(bounds, lx, ly, zoom = 1, includeResize = true) {
  const invZoom = 1 / Math.max(0.25, zoom)
  const pad = 6 * invZoom
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2

  const rotX = sx + sw / 2
  const rotY = sy - ROTATE_HANDLE_OFFSET * invZoom
  if (Math.hypot(lx - rotX, ly - rotY) <= 13 * invZoom) {
    return 'rotate'
  }

  if (!includeResize) return null

  const handles = [
    { id: 'nw', x: sx, y: sy },
    { id: 'ne', x: sx + sw, y: sy },
    { id: 'se', x: sx + sw, y: sy + sh },
    { id: 'sw', x: sx, y: sy + sh },
  ]

  for (const h of handles) {
    if (Math.hypot(lx - h.x, ly - h.y) <= 10 * invZoom) {
      return h.id
    }
  }

  const edgeTol = 5 * invZoom
  if (lx >= sx && lx <= sx + sw) {
    if (Math.abs(ly - sy) <= edgeTol) return 'n'
    if (Math.abs(ly - (sy + sh)) <= edgeTol) return 's'
  }
  if (ly >= sy && ly <= sy + sh) {
    if (Math.abs(lx - sx) <= edgeTol) return 'w'
    if (Math.abs(lx - (sx + sw)) <= edgeTol) return 'e'
  }

  return null
}

// Hit-tests resize and rotate handles on a potentially rotated group selection box
export function hitTestGroupResizeHandle(bounds, wx, wy, zoom = 1, angle = 0) {
  if (!bounds) return null
  let lx = wx
  let ly = wy
  if (angle) {
    const cx = bounds.x + bounds.width / 2
    const cy = bounds.y + bounds.height / 2
    const local = rotatePoint(wx, wy, cx, cy, -angle)
    lx = local.x
    ly = local.y
  }
  return hitTestBoxHandles(bounds, lx, ly, zoom, true)
}

// Returns true if world point (wx, wy) falls inside the padded selection box
export function isPointInSelectionBounds(bounds, wx, wy, zoom = 1, angle = 0) {
  if (!bounds) return false
  let lx = wx
  let ly = wy
  if (angle) {
    const cx = bounds.x + bounds.width / 2
    const cy = bounds.y + bounds.height / 2
    const local = rotatePoint(wx, wy, cx, cy, -angle)
    lx = local.x
    ly = local.y
  }
  const pad = 6 / Math.max(0.25, zoom)
  return (
    lx >= bounds.x - pad &&
    lx <= bounds.x + bounds.width + pad &&
    ly >= bounds.y - pad &&
    ly <= bounds.y + bounds.height + pad
  )
}

// Hit-tests arrow, rotate, corner, and edge handles for a single element
export function hitTestResizeHandle(el, wx, wy, zoom = 1) {
  if (!el) return null
  const invZoom = 1 / Math.max(0.25, zoom)
  const bounds = getElementBounds(el)
  const local = toLocalPoint(el, wx, wy)

  const isElbowArrow = el.type === 'arrow' && el.arrowType === 'elbow'

  for (const h of getArrowHandles(el)) {
    const tol = (h.id === 'arrow-start' || h.id === 'arrow-end' ? 5.5 : 8) * invZoom
    if (Math.hypot(local.x - h.x, local.y - h.y) <= tol) {
      return h.id
    }
  }

  if (isElbowArrow) return null

  return hitTestBoxHandles(bounds, local.x, local.y, zoom, el.type !== 'pen')
}

// Computes the quadratic Bezier control point for a curved arrow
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

// Returns true when an elbow arrow routes horizontally first
export function isElbowHorizontal(el) {
  if (!el) return true
  if (el.elbowAxis) return el.elbowAxis === 'h'
  return Math.abs(el.width) >= Math.abs(el.height)
}

// Returns interactive endpoint and midpoint handle positions for an arrow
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

// Computes the 4 orthogonal polyline vertices for an elbow arrow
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

// Returns the rendered pixel stroke width of a freehand pen element
export function getPenStrokeWidth(el) {
  return el.strokeWidth || 3
}

// Tests whether world point (wx, wy) hits an element within stroke/bounds tolerance
export function hitTestElement(el, wx, wy) {
  const effectiveStroke =
    el.type === 'pen' ? getPenStrokeWidth(el) / 2 : el.strokeWidth || 3
  const tolerance = Math.max(8, effectiveStroke + 5)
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
