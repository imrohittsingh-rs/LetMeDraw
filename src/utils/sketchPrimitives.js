export function createRng(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function getDashPattern(strokeStyle, strokeWidth) {
  if (strokeStyle === 'dashed') {
    return [Math.max(6, strokeWidth * 2.4), Math.max(5, strokeWidth * 1.8)]
  }
  if (strokeStyle === 'dotted') {
    return [Math.max(1, strokeWidth * 0.25), Math.max(4, strokeWidth * 1.9)]
  }
  return []
}

export function traceRoundedRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2)
  ctx.beginPath()
  if (r <= 0) {
    ctx.rect(x, y, w, h)
    return
  }
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function tracePolygon(ctx, pts, minSize, rounded) {
  ctx.beginPath()
  if (!rounded || minSize < 12) {
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y)
    }
    ctx.closePath()
    return
  }

  const ratio = 0.14
  const n = pts.length
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n]
    const curr = pts[i]
    const next = pts[(i + 1) % n]
    const p1x = curr.x + (prev.x - curr.x) * ratio
    const p1y = curr.y + (prev.y - curr.y) * ratio
    const p2x = curr.x + (next.x - curr.x) * ratio
    const p2y = curr.y + (next.y - curr.y) * ratio
    if (i === 0) {
      ctx.moveTo(p1x, p1y)
    } else {
      ctx.lineTo(p1x, p1y)
    }
    ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y)
  }
  ctx.closePath()
}

export function traceDiamond(ctx, x, y, w, h, rounded) {
  const cx = x + w / 2
  const cy = y + h / 2
  tracePolygon(
    ctx,
    [
      { x: cx, y },
      { x: x + w, y: cy },
      { x: cx, y: y + h },
      { x, y: cy },
    ],
    Math.min(w, h),
    rounded,
  )
}

export function traceTriangle(ctx, x, y, w, h, rounded) {
  tracePolygon(
    ctx,
    [
      { x: x + w / 2, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ],
    Math.min(w, h),
    rounded,
  )
}

export function traceEllipse(ctx, x, y, w, h) {
  ctx.beginPath()
  ctx.ellipse(
    x + w / 2,
    y + h / 2,
    Math.max(1, w / 2),
    Math.max(1, h / 2),
    0,
    0,
    Math.PI * 2,
  )
}

export function drawFillPattern(
  ctx,
  bounds,
  fillStyle,
  backgroundColor,
  traceFn,
  rng,
  sloppiness,
) {
  if (!backgroundColor || backgroundColor === 'transparent') return

  if (fillStyle === 'solid') {
    traceFn()
    ctx.fillStyle = backgroundColor
    ctx.fill()
    return
  }

  ctx.save()
  traceFn()
  ctx.clip()

  const { x, y, width, height } = bounds
  const diag = width + height
  const step = 9
  const jitter = sloppiness * 1.4

  ctx.strokeStyle = backgroundColor
  ctx.lineWidth = fillStyle === 'cross-hatch' ? 1.6 : 2
  ctx.lineCap = 'round'
  ctx.setLineDash([])

  ctx.beginPath()
  for (let offset = -height; offset < diag; offset += step) {
    const j1 = jitter ? (rng() - 0.5) * jitter : 0
    const j2 = jitter ? (rng() - 0.5) * jitter : 0
    ctx.moveTo(x + offset + j1, y - 4)
    ctx.lineTo(x + offset - height + j2, y + height + 4)
  }
  ctx.stroke()

  if (fillStyle === 'cross-hatch') {
    ctx.beginPath()
    for (let offset = -height; offset < diag; offset += step) {
      const j1 = jitter ? (rng() - 0.5) * jitter : 0
      const j2 = jitter ? (rng() - 0.5) * jitter : 0
      ctx.moveTo(x + offset + j1, y + height + 4)
      ctx.lineTo(x + offset - height + j2, y - 4)
    }
    ctx.stroke()
  }

  ctx.restore()
}

export function drawSketchyLine(ctx, x1, y1, x2, y2, sloppiness, rng) {
  if (sloppiness === 0) {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
    return
  }

  const passes = sloppiness === 2 ? 2 : 1
  const len = Math.hypot(x2 - x1, y2 - y1)
  const amp = Math.min(4.5, Math.max(0.8, len * 0.014)) * sloppiness

  for (let p = 0; p < passes; p++) {
    const mx = (x1 + x2) / 2 + (rng() - 0.5) * amp * 2
    const my = (y1 + y2) / 2 + (rng() - 0.5) * amp * 2
    const ox1 = (rng() - 0.5) * amp
    const oy1 = (rng() - 0.5) * amp
    const ox2 = (rng() - 0.5) * amp
    const oy2 = (rng() - 0.5) * amp
    ctx.beginPath()
    ctx.moveTo(x1 + ox1, y1 + oy1)
    ctx.quadraticCurveTo(mx, my, x2 + ox2, y2 + oy2)
    ctx.stroke()
  }
}

export function wrapTextLines(ctx, text, maxWidth) {
  const paragraphs = text.split('\n')
  const wrapped = []

  for (const para of paragraphs) {
    if (!para) {
      wrapped.push('')
      continue
    }
    const words = para.split(' ')
    let line = ''

    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word
      if (ctx.measureText(testLine).width <= maxWidth) {
        line = testLine
      } else {
        if (line) wrapped.push(line)
        if (ctx.measureText(word).width <= maxWidth) {
          line = word
        } else {
          let chunk = ''
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch
            } else {
              if (chunk) wrapped.push(chunk)
              chunk = ch
            }
          }
          line = chunk
        }
      }
    }
    wrapped.push(line)
  }

  return wrapped
}
