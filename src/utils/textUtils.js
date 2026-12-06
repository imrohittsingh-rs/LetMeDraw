import { FONT_FAMILIES } from '../constants/canvasDefaults'

let measureCtx = null

function getMeasureContext() {
  if (!measureCtx && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    measureCtx = canvas.getContext('2d')
  }
  return measureCtx
}

export function getFontFamilyCss(fontFamilyId = 'hand') {
  return (
    FONT_FAMILIES.find((f) => f.id === fontFamilyId)?.css ??
    FONT_FAMILIES[0].css
  )
}

export function buildCanvasFont({
  fontFamily = 'hand',
  fontSize = 20,
  fontWeight = 'normal',
  fontStyle = 'normal',
}) {
  const stylePart = fontStyle === 'italic' ? 'italic' : 'normal'
  const weightPart = fontWeight === 'bold' ? '700' : '500'
  return `${stylePart} ${weightPart} ${fontSize}px ${getFontFamilyCss(fontFamily)}`
}

export function measureTextBox(text = '', style = {}) {
  const fontSize = style.fontSize || 20
  const lineHeight = fontSize * 1.2
  const lines = (text || '').split('\n')
  const ctx = getMeasureContext()

  let maxWidth = 0
  if (ctx) {
    ctx.font = buildCanvasFont(style)
    for (const line of lines) {
      const w = ctx.measureText(line).width
      if (w > maxWidth) maxWidth = w
    }
  } else {
    const maxChars = Math.max(...lines.map((l) => l.length), 1)
    maxWidth = maxChars * fontSize * 0.62
  }

  const lastLineHeight = fontSize * 1.02
  const height =
    lines.length > 1
      ? (lines.length - 1) * lineHeight + lastLineHeight
      : lastLineHeight

  return {
    width: Math.max(24, Math.ceil(maxWidth) + 4),
    height: Math.max(lastLineHeight, Math.ceil(height)),
    lineHeight,
  }
}
