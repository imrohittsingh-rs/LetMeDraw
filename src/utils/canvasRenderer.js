import { SHAPES_BY_ID } from '../constants/shapesCatalog'
import {
  getArrowHandles,
  getCurvedArrowControl,
  getElbowArrowPoints,
  getElementBounds,
  getPenStrokeWidth,
  getSharpArrowBendPoint,
  isElbowHorizontal,
} from './geometry'
import { buildCanvasFont } from './textUtils'
import {
  createRng,
  drawFillPattern,
  drawSketchyLine,
  getDashPattern,
  traceArchDown,
  traceArchUp,
  traceCloud,
  traceEllipse,
  traceHeart,
  tracePolygon,
  traceRoundedRect,
  traceSpeechOval,
  wrapTextLines,
} from './sketchPrimitives'

// Draws a polygon shape with fill pattern and straight or sketchy edges
function drawPolygonShape(
  ctx,
  bounds,
  el,
  rng,
  sloppiness,
  isRound,
  vertices,
) {
  const { x, y, width, height } = bounds
  const minSize = Math.min(width, height)
  const scalePoints = (ox, oy, w, h) =>
    vertices.map(([nx, ny]) => ({ x: ox + nx * w, y: oy + ny * h }))

  const pts = scalePoints(x, y, width, height)
  const trace = () => tracePolygon(ctx, pts, minSize, isRound)
  drawFillPattern(
    ctx,
    bounds,
    el.fillStyle,
    el.backgroundColor,
    trace,
    rng,
    sloppiness,
  )

  if (sloppiness === 0 || isRound) {
    const passes = sloppiness === 2 ? 2 : 1
    for (let i = 0; i < passes; i++) {
      const j = sloppiness * 1.1
      const passPts =
        sloppiness === 0
          ? pts
          : scalePoints(
              x + (rng() - 0.5) * j,
              y + (rng() - 0.5) * j,
              width + (rng() - 0.5) * j,
              height + (rng() - 0.5) * j,
            )
      tracePolygon(ctx, passPts, minSize, isRound)
      ctx.stroke()
    }
    return
  }

  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    drawSketchyLine(ctx, a.x, a.y, b.x, b.y, sloppiness, rng)
  }
}

// Draws a curved/organic shape using the given path-tracing callback
function drawSmoothShape(ctx, bounds, el, rng, sloppiness, traceFn, jitterScale = 1.5) {
  const { x, y, width, height } = bounds
  const trace = () => traceFn(ctx, x, y, width, height)
  drawFillPattern(
    ctx,
    bounds,
    el.fillStyle,
    el.backgroundColor,
    trace,
    rng,
    sloppiness,
  )

  const passes = sloppiness === 2 ? 2 : 1
  for (let i = 0; i < passes; i++) {
    const j = sloppiness * jitterScale
    traceFn(
      ctx,
      x + (sloppiness ? (rng() - 0.5) * j : 0),
      y + (sloppiness ? (rng() - 0.5) * j : 0),
      width + (sloppiness ? (rng() - 0.5) * j : 0),
      height + (sloppiness ? (rng() - 0.5) * j : 0),
    )
    ctx.stroke()
  }
}

// Renders a single canvas element (shape, arrow, line, pen, text, note, or image)
export function renderElement(ctx, el, imageCache, editingId = null) {
  const rng = createRng(el.seed || 12345)
  const bounds = getElementBounds(el)
  const { x, y, width, height } = bounds
  const sloppiness = el.sloppiness ?? 1
  const isRound = el.edges !== 'sharp'

  ctx.save()
  if (el.angle) {
    const cx = x + width / 2
    const cy = y + height / 2
    ctx.translate(cx, cy)
    ctx.rotate(el.angle)
    ctx.translate(-cx, -cy)
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, (el.opacity ?? 100) / 100))
  ctx.strokeStyle = el.strokeColor || '#1e1e1e'
  ctx.fillStyle = el.strokeColor || '#1e1e1e'
  ctx.lineWidth = el.strokeWidth || 3
  ctx.lineCap = isRound ? 'round' : 'butt'
  ctx.lineJoin = isRound ? 'round' : 'miter'
  ctx.setLineDash(getDashPattern(el.strokeStyle || 'solid', el.strokeWidth || 3))

  const shapeDef = SHAPES_BY_ID[el.type]

  if (el.type === 'rectangle' || el.type === 'rounded-rectangle' || el.type === 'pill') {
    const isCapsule = el.type === 'pill'
    const isFixedRounded = el.type === 'rounded-rectangle'
    const radius = isCapsule
      ? Math.min(width, height) / 2
      : isFixedRounded
        ? Math.min(28, Math.min(width, height) * 0.24)
        : isRound
          ? Math.min(20, Math.min(width, height) * 0.2)
          : 0
    const trace = () => traceRoundedRect(ctx, x, y, width, height, radius)
    drawFillPattern(
      ctx,
      bounds,
      el.fillStyle,
      el.backgroundColor,
      trace,
      rng,
      sloppiness,
    )

    if (sloppiness === 0) {
      trace()
      ctx.stroke()
    } else if (isCapsule || isFixedRounded || (isRound && radius > 2)) {
      const passes = sloppiness === 2 ? 2 : 1
      for (let i = 0; i < passes; i++) {
        const j = sloppiness * 1.1
        traceRoundedRect(
          ctx,
          x + (rng() - 0.5) * j,
          y + (rng() - 0.5) * j,
          width + (rng() - 0.5) * j,
          height + (rng() - 0.5) * j,
          radius,
        )
        ctx.stroke()
      }
    } else {
      drawSketchyLine(ctx, x, y, x + width, y, sloppiness, rng)
      drawSketchyLine(ctx, x + width, y, x + width, y + height, sloppiness, rng)
      drawSketchyLine(ctx, x + width, y + height, x, y + height, sloppiness, rng)
      drawSketchyLine(ctx, x, y + height, x, y, sloppiness, rng)
    }
  } else if (el.type === 'circle') {
    drawSmoothShape(ctx, bounds, el, rng, sloppiness, traceEllipse)
  } else if (el.type === 'heart') {
    drawSmoothShape(ctx, bounds, el, rng, sloppiness, traceHeart, 1.2)
  } else if (el.type === 'cloud') {
    drawSmoothShape(ctx, bounds, el, rng, sloppiness, traceCloud, 1.2)
  } else if (el.type === 'speech-oval') {
    drawSmoothShape(ctx, bounds, el, rng, sloppiness, traceSpeechOval, 1.1)
  } else if (el.type === 'arch-down') {
    drawSmoothShape(ctx, bounds, el, rng, sloppiness, traceArchDown, 1.1)
  } else if (el.type === 'arch-up') {
    drawSmoothShape(ctx, bounds, el, rng, sloppiness, traceArchUp, 1.1)
  } else if (shapeDef?.kind === 'polygon' && shapeDef.vertices) {
    drawPolygonShape(ctx, bounds, el, rng, sloppiness, isRound, shapeDef.vertices)
  } else if (el.type === 'line' || el.type === 'arrow') {
    const x1 = el.x
    const y1 = el.y
    const x2 = el.x + el.width
    const y2 = el.y + el.height
    const arrowType = el.type === 'arrow' ? el.arrowType || 'sharp' : 'sharp'

    let headAngle = Math.atan2(y2 - y1, x2 - x1)

    if (arrowType === 'curved') {
      const { cpx, cpy } = getCurvedArrowControl(el)
      const passes = sloppiness === 2 ? 2 : 1
      for (let i = 0; i < passes; i++) {
        const j = sloppiness * 1.4
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.quadraticCurveTo(
          cpx + (sloppiness ? (rng() - 0.5) * j : 0),
          cpy + (sloppiness ? (rng() - 0.5) * j : 0),
          x2,
          y2,
        )
        ctx.stroke()
      }
      headAngle = Math.atan2(y2 - cpy, x2 - cpx)
    } else if (arrowType === 'elbow') {
      const pts = getElbowArrowPoints(el)
      if (sloppiness === 0 || isRound) {
        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        if (isRound) {
          const s0 = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
          const s1 = Math.hypot(pts[2].x - pts[1].x, pts[2].y - pts[1].y)
          const s2 = Math.hypot(pts[3].x - pts[2].x, pts[3].y - pts[2].y)
          const r1 = Math.min(10, s0 / 2, s1 / 2)
          const r2 = Math.min(10, s1 / 2, s2 / 2)
          if (r1 > 0) ctx.arcTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y, r1)
          else ctx.lineTo(pts[1].x, pts[1].y)
          if (r2 > 0) ctx.arcTo(pts[2].x, pts[2].y, pts[3].x, pts[3].y, r2)
          else ctx.lineTo(pts[2].x, pts[2].y)
        } else {
          ctx.lineTo(pts[1].x, pts[1].y)
          ctx.lineTo(pts[2].x, pts[2].y)
        }
        ctx.lineTo(pts[3].x, pts[3].y)
        ctx.stroke()
      } else {
        for (let i = 0; i < pts.length - 1; i++) {
          drawSketchyLine(
            ctx,
            pts[i].x,
            pts[i].y,
            pts[i + 1].x,
            pts[i + 1].y,
            sloppiness,
            rng,
          )
        }
      }
      const dxEnd = x2 - pts[2].x
      const dyEnd = y2 - pts[2].y
      headAngle = isElbowHorizontal(el)
        ? Math.atan2(0, dxEnd || x2 - x1)
        : Math.atan2(dyEnd || y2 - y1, 0)
    } else if (arrowType === 'sharp' && el.bendOffset) {
      const bend = getSharpArrowBendPoint(el)
      drawSketchyLine(ctx, x1, y1, bend.x, bend.y, sloppiness, rng)
      drawSketchyLine(ctx, bend.x, bend.y, x2, y2, sloppiness, rng)
      headAngle = Math.atan2(y2 - bend.y, x2 - bend.x)
    } else {
      drawSketchyLine(ctx, x1, y1, x2, y2, sloppiness, rng)
    }

    if (el.type === 'arrow') {
      const headLen = Math.max(12, (el.strokeWidth || 3) * 3.2)
      const spread = Math.PI / 7
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(
        x2 - headLen * Math.cos(headAngle - spread),
        y2 - headLen * Math.sin(headAngle - spread),
      )
      ctx.lineTo(x2, y2)
      ctx.lineTo(
        x2 - headLen * Math.cos(headAngle + spread),
        y2 - headLen * Math.sin(headAngle + spread),
      )
      ctx.stroke()
    }
  } else if (el.type === 'pen' && el.points?.length) {
    const pts = el.points
    const strokeW = getPenStrokeWidth(el)
    ctx.lineWidth = strokeW
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.setLineDash([])
    ctx.beginPath()
    if (pts.length === 1) {
      ctx.arc(
        pts[0].x,
        pts[0].y,
        Math.max(1, strokeW / 2),
        0,
        Math.PI * 2,
      )
      ctx.fill()
    } else {
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2
        const midY = (pts[i].y + pts[i + 1].y) / 2
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY)
      }
      const last = pts[pts.length - 1]
      ctx.lineTo(last.x, last.y)
      ctx.stroke()
    }
  } else if (el.type === 'text' && el.text && el.id !== editingId) {
    const fontSize = el.fontSize || 20
    const align = el.textAlign || 'left'
    const lineHeight = fontSize * 1.2
    const lines = el.text.split('\n')

    if (el.backgroundColor && el.backgroundColor !== 'transparent') {
      const padX = 6
      const padTop = 2
      const padBottom = 1
      const textHeight =
        lines.length > 1
          ? (lines.length - 1) * lineHeight + fontSize * 1.02
          : fontSize * 1.02
      traceRoundedRect(
        ctx,
        x - padX,
        y - padTop,
        bounds.width + padX * 2,
        textHeight + padTop + padBottom,
        6,
      )
      ctx.fillStyle = el.backgroundColor
      ctx.fill()
    }

    const xAnchor =
      align === 'center'
        ? el.x + bounds.width / 2
        : align === 'right'
          ? el.x + bounds.width
          : el.x

    ctx.font = buildCanvasFont(el)
    ctx.textBaseline = 'top'
    ctx.textAlign = align
    ctx.fillStyle = el.strokeColor || '#1e1e1e'
    lines.forEach((line, index) => {
      ctx.fillText(line, xAnchor, el.y + index * lineHeight)
    })
  } else if (el.type === 'note') {
    const radius = Math.min(14, Math.min(width, height) * 0.08)
    const noteFill =
      el.backgroundColor && el.backgroundColor !== 'transparent'
        ? el.backgroundColor
        : '#fde272'

    // Offset drop-shadow card matching sticky note style
    traceRoundedRect(ctx, x + 5, y + 5, width, height, radius)
    ctx.fillStyle = '#dcdce0'
    ctx.fill()

    // Main sticky note body
    traceRoundedRect(ctx, x, y, width, height, radius)
    ctx.fillStyle = noteFill
    ctx.fill()
    ctx.setLineDash([])
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)'
    ctx.stroke()

    const padX = 16
    const padTop = 16
    const padBottom = 38

    if (el.text && el.id !== editingId) {
      const fontSize = 15
      const lineHeight = fontSize * 1.4
      ctx.save()
      traceRoundedRect(ctx, x, y, width, height, radius)
      ctx.clip()
      ctx.font = `400 ${fontSize}px "Assistant", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'left'
      ctx.fillStyle = el.strokeColor || '#1e1e1e'
      const lines = wrapTextLines(ctx, el.text, Math.max(20, width - padX * 2))
      lines.forEach((line, idx) => {
        const lineY = y + padTop + idx * lineHeight
        if (lineY + lineHeight <= y + height - padBottom + 6) {
          ctx.fillText(line, x + padX, lineY)
        }
      })
      ctx.restore()
    }

    if (el.dateLabel) {
      ctx.font = `400 14px "Assistant", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
      ctx.textAlign = 'right'
      ctx.textBaseline = 'bottom'
      ctx.fillStyle = el.strokeColor || '#1e1e1e'
      ctx.fillText(el.dateLabel, x + width - 16, y + height - 14)
    }
  } else if (el.type === 'image' && el.src) {
    if (el.isIcon && el.backgroundColor && el.backgroundColor !== 'transparent') {
      const radius = Math.min(14, Math.min(width, height) * 0.14)
      traceRoundedRect(ctx, x, y, width, height, radius)
      ctx.fillStyle = el.backgroundColor
      ctx.fill()
    }
    const img = imageCache?.get(el.src)
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x, y, width, height)
    }
  }

  ctx.restore()
}

// Draws a circular handle with optional stroke outline
function drawCircleHandle(ctx, x, y, radius, fill, stroke, lineWidth = 1.5) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }
}

// Draws the 4 circular corner resize handles around a selection rectangle
function drawCornerHandles(ctx, sx, sy, sw, sh, invZoom) {
  const cornerRadius = 6 * invZoom
  const cornerStrokeWidth = 1.5 * invZoom
  const handles = [
    { x: sx, y: sy },
    { x: sx + sw, y: sy },
    { x: sx + sw, y: sy + sh },
    { x: sx, y: sy + sh },
  ]

  for (const h of handles) {
    drawCircleHandle(
      ctx,
      h.x,
      h.y,
      cornerRadius,
      '#ffffff',
      '#5b57d1',
      cornerStrokeWidth,
    )
  }
}

// purple selection box and circular corner resize handles
export function renderSelectionBox(ctx, el, zoom = 1) {
  const invZoom = 1 / Math.max(0.25, zoom)
  const bounds = getElementBounds(el)
  const pad = 6 * invZoom
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2
  const cx = bounds.x + bounds.width / 2
  const cy = bounds.y + bounds.height / 2

  ctx.save()
  if (el.angle) {
    ctx.translate(cx, cy)
    ctx.rotate(el.angle)
    ctx.translate(-cx, -cy)
  }

  const isElbowArrow = el.type === 'arrow' && el.arrowType === 'elbow'

  if (!isElbowArrow) {
    ctx.strokeStyle = '#5b57d1'
    ctx.lineWidth = 1.25 * invZoom
    ctx.setLineDash([])
    ctx.strokeRect(sx, sy, sw, sh)
  }

  for (const h of getArrowHandles(el)) {
    if (h.kind === 'endpoint-active') {
      drawCircleHandle(ctx, h.x, h.y, 9 * invZoom, 'rgba(91, 87, 209, 0.25)', null)
    }
    if (h.kind === 'midpoint') {
      drawCircleHandle(ctx, h.x, h.y, 4.5 * invZoom, '#b4b0f7', null)
    } else {
      drawCircleHandle(ctx, h.x, h.y, 4.5 * invZoom, '#ffffff', '#5b57d1', 1.5 * invZoom)
    }
  }

  if (el.type === 'pen' || isElbowArrow) {
    ctx.restore()
    return
  }

  drawCornerHandles(ctx, sx, sy, sw, sh, invZoom)
  ctx.restore()
}

// Draws a subtle dashed highlight around each item in a multi-selection
export function renderMultiSelectionHighlight(ctx, el, zoom = 1) {
  const invZoom = 1 / Math.max(0.25, zoom)
  const bounds = getElementBounds(el)
  const pad = 4 * invZoom
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2
  const cx = bounds.x + bounds.width / 2
  const cy = bounds.y + bounds.height / 2

  ctx.save()
  if (el.angle) {
    ctx.translate(cx, cy)
    ctx.rotate(el.angle)
    ctx.translate(-cx, -cy)
  }
  ctx.strokeStyle = 'rgba(91, 87, 209, 0.55)'
  ctx.lineWidth = 1 * invZoom
  ctx.setLineDash([4 * invZoom, 3 * invZoom])
  ctx.strokeRect(sx, sy, sw, sh)
  ctx.restore()
}

// Draws the combined selection box and corner handles for multiple selected items
export function renderGroupSelectionBox(ctx, bounds, zoom = 1, angle = 0) {
  if (!bounds) return
  const invZoom = 1 / Math.max(0.25, zoom)
  const pad = 6 * invZoom
  const sx = bounds.x - pad
  const sy = bounds.y - pad
  const sw = bounds.width + pad * 2
  const sh = bounds.height + pad * 2

  ctx.save()
  if (angle) {
    const cx = bounds.x + bounds.width / 2
    const cy = bounds.y + bounds.height / 2
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.translate(-cx, -cy)
  }
  ctx.strokeStyle = '#5b57d1'
  ctx.lineWidth = 1.25 * invZoom
  ctx.setLineDash([])
  ctx.strokeRect(sx, sy, sw, sh)
  drawCornerHandles(ctx, sx, sy, sw, sh, invZoom)
  ctx.restore()
}

// Draws the translucent cursor marquee selection rectangle
export function renderMarqueeBox(ctx, rect, zoom = 1) {
  if (!rect) return
  const invZoom = 1 / Math.max(0.25, zoom)
  ctx.save()
  ctx.fillStyle = 'rgba(91, 87, 209, 0.08)'
  ctx.strokeStyle = '#5b57d1'
  ctx.lineWidth = 1.25 * invZoom
  ctx.setLineDash([])
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height)
  ctx.restore()
}
