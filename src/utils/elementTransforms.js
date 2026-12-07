import { MIN_NOTE_HEIGHT, MIN_NOTE_WIDTH } from '../constants/canvasDefaults'
import { isShapeType } from '../constants/shapesCatalog'
import {
  getElementBounds,
  getElementCenter,
  isElbowHorizontal,
  normalizeRect,
  rotatePoint,
  toLocalPoint,
} from './geometry'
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

function scaleOffset(offset, sx, sy) {
  return offset ? { x: offset.x * sx, y: offset.y * sy } : offset
}

export function adjustArrowHandleTo(initialEl, handle, wx, wy) {
  const local = toLocalPoint(initialEl, wx, wy)

  if (handle === 'arrow-start' || handle === 'arrow-end') {
    const x1 = handle === 'arrow-start' ? local.x : initialEl.x
    const y1 = handle === 'arrow-start' ? local.y : initialEl.y
    const x2 =
      handle === 'arrow-end' ? local.x : initialEl.x + initialEl.width
    const y2 =
      handle === 'arrow-end' ? local.y : initialEl.y + initialEl.height

    const initBounds = getElementBounds(initialEl)
    const nextEl = { ...initialEl, x: x1, y: y1, width: x2 - x1, height: y2 - y1 }
    if (!initialEl.angle) return nextEl

    const nextBounds = getElementBounds(nextEl)
    const pos = repositionForRotation(
      initBounds,
      nextBounds.x,
      nextBounds.y,
      nextBounds.width,
      nextBounds.height,
      initialEl.angle,
    )
    return {
      ...nextEl,
      x: x1 + (pos.x - nextBounds.x),
      y: y1 + (pos.y - nextBounds.y),
    }
  }

  const mx = initialEl.x + initialEl.width / 2
  const my = initialEl.y + initialEl.height / 2

  if (initialEl.arrowType === 'elbow') {
    const horizontal = isElbowHorizontal(initialEl)
    const elbowAxis = horizontal ? 'h' : 'v'

    if (handle === 'curve') {
      return {
        ...initialEl,
        elbowAxis,
        elbowOffset: horizontal ? local.x - mx : local.y - my,
      }
    }

    const angle = initialEl.angle || 0
    const initBounds = normalizeRect(
      initialEl.x,
      initialEl.y,
      initialEl.width,
      initialEl.height,
    )
    let nextX = initialEl.x
    let nextY = initialEl.y
    let nextW = initialEl.width
    let nextH = initialEl.height

    if (horizontal) {
      if (handle === 'elbow-start') {
        const y2 = initialEl.y + initialEl.height
        nextY = local.y
        nextH = y2 - local.y
      } else {
        nextH = local.y - initialEl.y
      }
    } else if (handle === 'elbow-start') {
      const x2 = initialEl.x + initialEl.width
      nextX = local.x
      nextW = x2 - local.x
    } else {
      nextW = local.x - initialEl.x
    }

    const nextNorm = normalizeRect(nextX, nextY, nextW, nextH)
    const pos = repositionForRotation(
      initBounds,
      nextNorm.x,
      nextNorm.y,
      nextNorm.width,
      nextNorm.height,
      angle,
    )
    return {
      ...initialEl,
      elbowAxis,
      x: nextW < 0 ? pos.x + nextNorm.width : pos.x,
      y: nextH < 0 ? pos.y + nextNorm.height : pos.y,
      width: nextW,
      height: nextH,
    }
  }

  if (initialEl.arrowType === 'curved') {
    return {
      ...initialEl,
      curveOffset: {
        x: 2 * (local.x - mx),
        y: 2 * (local.y - my),
      },
    }
  }

  return {
    ...initialEl,
    arrowType: 'sharp',
    bendOffset: {
      x: local.x - mx,
      y: local.y - my,
    },
  }
}

export function rotateElementTo(interaction, wx, wy, shiftKey) {
  const { cx, cy } = interaction
  const currentAngle = Math.atan2(wy - cy, wx - cx)
  let delta = currentAngle - interaction.prevPointerAngle
  if (delta > Math.PI) delta -= Math.PI * 2
  if (delta < -Math.PI) delta += Math.PI * 2
  interaction.prevPointerAngle = currentAngle
  interaction.rawAngle += delta

  let nextAngle = interaction.rawAngle
  if (shiftKey) {
    const snap = Math.PI / 12 // 15-degree increments
    nextAngle = Math.round(nextAngle / snap) * snap
  }
  return nextAngle
}

export function formatSignedDegrees(angleRad) {
  let deg = Math.round(((angleRad || 0) * 180) / Math.PI) % 360
  if (deg > 180) deg -= 360
  if (deg <= -180) deg += 360
  if (deg === 0) return '0°'
  return deg > 0 ? `+${deg}°` : `${deg}°`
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

function resizeProportionalBox(initialBounds, handle, angle, local) {
  const initW = Math.max(1, initialBounds.width)
  const initH = Math.max(1, initialBounds.height)
  const minScale = Math.min(1, Math.max(12 / initW, 12 / initH))

  const hasX = handle.includes('e') || handle.includes('w')
  const hasY = handle.includes('n') || handle.includes('s')

  const rawW = handle.includes('e')
    ? local.x - initialBounds.x
    : handle.includes('w')
      ? initialBounds.x + initW - local.x
      : initW
  const rawH = handle.includes('s')
    ? local.y - initialBounds.y
    : handle.includes('n')
      ? initialBounds.y + initH - local.y
      : initH

  const rawScale =
    hasX && hasY
      ? Math.max(rawW / initW, rawH / initH)
      : hasX
        ? rawW / initW
        : rawH / initH
  const scale = Math.max(minScale, rawScale)

  const width = initW * scale
  const height = initH * scale

  const localX = handle.includes('w')
    ? initialBounds.x + initW - width
    : handle.includes('e')
      ? initialBounds.x
      : initialBounds.x + (initW - width) / 2
  const localY = handle.includes('n')
    ? initialBounds.y + initH - height
    : handle.includes('s')
      ? initialBounds.y
      : initialBounds.y + (initH - height) / 2

  const pos = repositionForRotation(initialBounds, localX, localY, width, height, angle)
  return { x: pos.x, y: pos.y, width, height }
}

export function resizeElementTo({ initialBounds, handle, initialEl }, wx, wy) {
  const angle = initialEl.angle || 0
  const local = toLocalPoint(initialEl, wx, wy)

  if (initialEl.isIcon) {
    return {
      ...initialEl,
      ...resizeProportionalBox(initialBounds, handle, angle, local),
    }
  }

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
    const initW = Math.max(1, initialBounds.width)
    const initH = Math.max(1, initialBounds.height)
    const sx = width / initW
    const sy = height / initH

    const x1 = pos.x + (initialEl.x - initialBounds.x) * sx
    const y1 = pos.y + (initialEl.y - initialBounds.y) * sy
    const x2 = pos.x + (initialEl.x + initialEl.width - initialBounds.x) * sx
    const y2 = pos.y + (initialEl.y + initialEl.height - initialBounds.y) * sy

    const nextBendOffset =
      initialEl.type === 'arrow'
        ? scaleOffset(initialEl.bendOffset, sx, sy)
        : initialEl.bendOffset
    const nextCurveOffset =
      initialEl.type === 'arrow'
        ? scaleOffset(initialEl.curveOffset, sx, sy)
        : initialEl.curveOffset
    const nextElbowOffset =
      initialEl.type === 'arrow' && initialEl.elbowOffset
        ? isElbowHorizontal(initialEl)
          ? initialEl.elbowOffset * sx
          : initialEl.elbowOffset * sy
        : initialEl.elbowOffset
    return {
      ...initialEl,
      x: x1,
      y: y1,
      width: x2 - x1,
      height: y2 - y1,
      bendOffset: nextBendOffset,
      curveOffset: nextCurveOffset,
      elbowOffset: nextElbowOffset,
    }
  }

  return { ...initialEl, x: pos.x, y: pos.y, width, height }
}

export function rotateGroupElements(initialElements, groupCenter, deltaAngle) {
  return initialElements.map((el) => {
    const { cx, cy } = getElementCenter(el)
    const nextCenter = rotatePoint(cx, cy, groupCenter.x, groupCenter.y, deltaAngle)
    const moved = moveElementBy(el, nextCenter.x - cx, nextCenter.y - cy)
    return { ...moved, angle: (el.angle || 0) + deltaAngle }
  })
}

export function resizeGroupElements(
  initialBounds,
  handle,
  initialElements,
  wx,
  wy,
  shiftKey = false,
  groupAngle = 0,
) {
  const initW = Math.max(1, initialBounds.width)
  const initH = Math.max(1, initialBounds.height)
  const initCx = initialBounds.x + initW / 2
  const initCy = initialBounds.y + initH / 2
  const local = groupAngle
    ? rotatePoint(wx, wy, initCx, initCy, -groupAngle)
    : { x: wx, y: wy }

  const hasX = handle.includes('e') || handle.includes('w')
  const hasY = handle.includes('n') || handle.includes('s')

  let { x, y, width, height } = initialBounds
  if (shiftKey && hasX && hasY) {
    const box = resizeProportionalBox(initialBounds, handle, 0, local)
    x = box.x
    y = box.y
    width = box.width
    height = box.height
  } else {
    const minSize = 12
    if (handle.includes('e')) width = Math.max(minSize, local.x - x)
    if (handle.includes('s')) height = Math.max(minSize, local.y - y)
    if (handle.includes('w')) {
      const right = x + width
      x = Math.min(local.x, right - minSize)
      width = right - x
    }
    if (handle.includes('n')) {
      const bottom = y + height
      y = Math.min(local.y, bottom - minSize)
      height = bottom - y
    }
  }

  const pos = repositionForRotation(initialBounds, x, y, width, height, groupAngle)
  const nextBounds = { x: pos.x, y: pos.y, width, height }

  const sx = width / initW
  const sy = height / initH
  const uniform = hasX && hasY ? Math.max(sx, sy) : hasX ? sx : sy

  const elements = initialElements.map((el) => {
    const elBounds = getElementBounds(el)
    const elCx = elBounds.x + elBounds.width / 2
    const elCy = elBounds.y + elBounds.height / 2

    let newCx
    let newCy
    if (groupAngle) {
      const localElC = rotatePoint(elCx, elCy, initCx, initCy, -groupAngle)
      const scaledLocalCx = x + ((localElC.x - initialBounds.x) / initW) * width
      const scaledLocalCy = y + ((localElC.y - initialBounds.y) / initH) * height
      const worldElC = rotatePoint(scaledLocalCx, scaledLocalCy, initCx, initCy, groupAngle)
      newCx = worldElC.x
      newCy = worldElC.y
    } else {
      newCx = x + ((elCx - initialBounds.x) / initW) * width
      newCy = y + ((elCy - initialBounds.y) / initH) * height
    }

    const forceUniform = Boolean(groupAngle || el.angle)

    if (el.type === 'pen' && el.points?.length) {
      return {
        ...el,
        points: el.points.map((pt) =>
          forceUniform
            ? {
                x: newCx + (pt.x - elCx) * uniform,
                y: newCy + (pt.y - elCy) * uniform,
              }
            : {
                x: x + ((pt.x - initialBounds.x) / initW) * width,
                y: y + ((pt.y - initialBounds.y) / initH) * height,
              },
        ),
      }
    }

    if (el.type === 'text') {
      const nextFontSize = Math.max(
        8,
        Math.min(240, Math.round((el.fontSize || 20) * uniform)),
      )
      const measured = measureTextBox(el.text || '', {
        ...el,
        fontSize: nextFontSize,
      })
      return {
        ...el,
        x: newCx - measured.width / 2,
        y: newCy - measured.height / 2,
        width: measured.width,
        height: measured.height,
        fontSize: nextFontSize,
      }
    }

    if (el.isIcon) {
      const nextW = Math.max(12, el.width * uniform)
      const nextH = Math.max(12, el.height * uniform)
      return {
        ...el,
        x: newCx - nextW / 2,
        y: newCy - nextH / 2,
        width: nextW,
        height: nextH,
      }
    }

    if (el.type === 'line' || el.type === 'arrow') {
      const esx = forceUniform ? uniform : sx
      const esy = forceUniform ? uniform : sy
      const x1 = forceUniform
        ? newCx + (el.x - elCx) * uniform
        : x + ((el.x - initialBounds.x) / initW) * width
      const y1 = forceUniform
        ? newCy + (el.y - elCy) * uniform
        : y + ((el.y - initialBounds.y) / initH) * height
      const x2 = forceUniform
        ? newCx + (el.x + el.width - elCx) * uniform
        : x + ((el.x + el.width - initialBounds.x) / initW) * width
      const y2 = forceUniform
        ? newCy + (el.y + el.height - elCy) * uniform
        : y + ((el.y + el.height - initialBounds.y) / initH) * height

      return {
        ...el,
        x: x1,
        y: y1,
        width: x2 - x1,
        height: y2 - y1,
        bendOffset:
          el.type === 'arrow' ? scaleOffset(el.bendOffset, esx, esy) : el.bendOffset,
        curveOffset:
          el.type === 'arrow' ? scaleOffset(el.curveOffset, esx, esy) : el.curveOffset,
        elbowOffset:
          el.type === 'arrow' && el.elbowOffset
            ? isElbowHorizontal(el)
              ? el.elbowOffset * esx
              : el.elbowOffset * esy
            : el.elbowOffset,
      }
    }

    const minW = el.type === 'note' ? MIN_NOTE_WIDTH : 8
    const minH = el.type === 'note' ? MIN_NOTE_HEIGHT : 8
    const esx = forceUniform ? uniform : sx
    const esy = forceUniform ? uniform : sy
    const nextW = Math.max(minW, el.width * esx)
    const nextH = Math.max(minH, el.height * esy)
    return {
      ...el,
      x: newCx - nextW / 2,
      y: newCy - nextH / 2,
      width: nextW,
      height: nextH,
    }
  })

  return { elements, nextBounds }
}

export function updateDrawDraft(draft, startX, startY, wx, wy, shiftKey) {
  if (draft.type === 'pen') {
    return { ...draft, points: [...draft.points, { x: wx, y: wy }] }
  }

  let dx = wx - startX
  let dy = wy - startY

  if (shiftKey) {
    if (isShapeType(draft.type)) {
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
