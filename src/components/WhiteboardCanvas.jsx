import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { useCanvasInteractions } from '../hooks/useCanvasInteractions'
import { renderElement, renderSelectionBox } from '../utils/canvasRenderer'
import {
  getElementBounds,
  ROTATE_HANDLE_OFFSET,
  rotatePoint,
} from '../utils/geometry'
import { RotateIcon } from './CanvasIcons'
import { InlineEditors } from './InlineEditors'
import { ShapeActionsOverlay } from './ShapeActionsOverlay'

export function WhiteboardCanvas({
  ref,
  elements,
  selectedId,
  activeTool,
  styleProps,
  showGrid,
  pan,
  zoom,
  onSelectElement,
  onChangeElements,
  onCommitElements,
  onPanChange,
  onZoomChange,
  onDuplicateSelected,
  onDeleteSelected,
  onAutoSwitchToSelect,
}) {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const imageCacheRef = useRef(new Map())
  const gridPatternId = useId()
  const [viewport, setViewport] = useState({ width: 0, height: 0 })

  const {
    textInputRef,
    noteInputRef,
    draftElement,
    textDraft,
    noteDraft,
    spacePressed,
    isPanning,
    hoverCursor,
    laserSegments,
    laserTip,
    rotationFeedback,
    setTextDraft,
    setNoteDraft,
    commitTextDraft,
    commitNoteDraft,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerLeave,
    handleDoubleClick,
  } = useCanvasInteractions({
    canvasRef,
    elements,
    selectedId,
    activeTool,
    styleProps,
    pan,
    zoom,
    onSelectElement,
    onChangeElements,
    onCommitElements,
    onPanChange,
    onZoomChange,
    onAutoSwitchToSelect,
  })

  // Preload any images referenced by elements
  useEffect(() => {
    elements.forEach((el) => {
      if (el.type === 'image' && el.src && !imageCacheRef.current.has(el.src)) {
        const img = new Image()
        img.onload = () => {
          onChangeElements((prev) => [...prev])
        }
        img.src = el.src
        imageCacheRef.current.set(el.src, img)
      }
    })
  }, [elements, onChangeElements])

  // Render scene whenever elements, draft, selection, pan, or zoom change
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const rect = container.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.max(1, Math.floor(rect.width * dpr))
    const height = Math.max(1, Math.floor(rect.height * dpr))

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }

    const ctx = canvas.getContext('2d')
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, rect.width, rect.height)

    ctx.translate(pan.x, pan.y)
    ctx.scale(zoom, zoom)

    const editingId = noteDraft?.id ?? textDraft?.id ?? null

    for (const el of elements) {
      renderElement(ctx, el, imageCacheRef.current, editingId)
    }

    if (draftElement) {
      renderElement(ctx, draftElement, imageCacheRef.current, editingId)
    }

    if (selectedId && !draftElement) {
      const selectedEl = elements.find((el) => el.id === selectedId)
      if (selectedEl) {
        renderSelectionBox(ctx, selectedEl, zoom)
      }
    }

    ctx.restore()
  }, [draftElement, elements, noteDraft, pan, selectedId, textDraft, zoom])

  // Keep canvas crisp on container resize
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect) {
        setViewport({ width: rect.width, height: rect.height })
      }
      onPanChange((prev) => ({ ...prev }))
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [onPanChange])

  useImperativeHandle(
    ref,
    () => ({
      exportPng() {
        const canvas = canvasRef.current
        if (!canvas) return
        const exportCanvas = document.createElement('canvas')
        exportCanvas.width = canvas.width
        exportCanvas.height = canvas.height
        const ctx = exportCanvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height)
        ctx.drawImage(canvas, 0, 0)

        const link = document.createElement('a')
        link.download = 'letmedraw-sketch.png'
        link.href = exportCanvas.toDataURL('image/png')
        link.click()
      },
    }),
    [],
  )

  const cursorClass = isPanning
    ? 'cursor-grabbing'
    : activeTool === 'hand' || spacePressed
      ? 'cursor-grab'
      : activeTool === 'select'
        ? ''
        : activeTool === 'text'
          ? 'cursor-text'
          : activeTool === 'pen'
            ? 'cursor-pen'
            : activeTool === 'laser'
              ? 'cursor-laser'
              : 'cursor-crosshair'

  const selectCursorStyle =
    !isPanning && activeTool === 'select' && !spacePressed
      ? { cursor: hoverCursor || 'default' }
      : undefined

  const editingNote = noteDraft
    ? elements.find((el) => el.id === noteDraft.id)
    : null
  const editingText = textDraft?.id
    ? elements.find((el) => el.id === textDraft.id)
    : null
  const activeSelectedEl =
    selectedId && !draftElement && !textDraft && !noteDraft
      ? elements.find((el) => el.id === selectedId)
      : null
  const selectedElement = rotationFeedback ? null : activeSelectedEl

  let rotateHandlePos = null
  if (
    activeSelectedEl &&
    !(activeSelectedEl.type === 'arrow' && activeSelectedEl.arrowType === 'elbow')
  ) {
    const invZoom = 1 / Math.max(0.25, zoom)
    const bounds = getElementBounds(activeSelectedEl)
    const cx = bounds.x + bounds.width / 2
    const cy = bounds.y + bounds.height / 2
    const localRotY = bounds.y - (6 + ROTATE_HANDLE_OFFSET) * invZoom
    const worldRot = rotatePoint(cx, localRotY, cx, cy, activeSelectedEl.angle || 0)
    rotateHandlePos = {
      x: worldRot.x * zoom + pan.x,
      y: worldRot.y * zoom + pan.y,
    }
  }

  const gridStep = 20 * zoom
  const gridOffsetX = ((pan.x % gridStep) + gridStep) % gridStep
  const gridOffsetY = ((pan.y % gridStep) + gridStep) % gridStep
  const gridDotRadius = Math.max(0.55, zoom)

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-white"
    >
      {showGrid && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <defs>
            <pattern
              id={gridPatternId}
              width={gridStep}
              height={gridStep}
              x={gridOffsetX}
              y={gridOffsetY}
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx={gridStep / 2}
                cy={gridStep / 2}
                r={gridDotRadius}
                fill="#d8dce3"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${gridPatternId})`} />
        </svg>
      )}

      <canvas
        ref={canvasRef}
        id="canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onDoubleClick={handleDoubleClick}
        style={selectCursorStyle}
        className={`relative block w-full h-full touch-none ${cursorClass}`}
      />

      {(laserSegments.length > 0 || (activeTool === 'laser' && laserTip)) && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {laserSegments.map((seg) => (
              <path
                key={seg.id}
                d={seg.d}
                vectorEffect="non-scaling-stroke"
                className="laser-trail"
              />
            ))}
          </g>
          {activeTool === 'laser' && laserTip && (
            <circle
              cx={laserTip.x * zoom + pan.x}
              cy={laserTip.y * zoom + pan.y}
              r={3.5}
              className="laser-dot"
            />
          )}
        </svg>
      )}

      {rotateHandlePos && (
        <div
          aria-hidden="true"
          style={{
            left: `${rotateHandlePos.x}px`,
            top: `${rotateHandlePos.y}px`,
            transform: `translate(-50%, -50%) rotate(${activeSelectedEl.angle || 0}rad)`,
          }}
          className="pointer-events-none absolute z-10 w-6 h-6 rounded-full bg-white border border-[#5b57d1] text-[#5b57d1] shadow-[0_1px_4px_rgba(0,0,0,0.12)] flex items-center justify-center"
        >
          <RotateIcon size={11} />
        </div>
      )}

      <ShapeActionsOverlay
        element={selectedElement}
        pan={pan}
        zoom={zoom}
        viewport={viewport}
        rotateHandlePos={rotateHandlePos}
        onDuplicateSelected={onDuplicateSelected}
        onDeleteSelected={onDeleteSelected}
      />

      {rotationFeedback && (
        <div
          aria-live="polite"
          style={{
            left: `${
              viewport.width
                ? Math.min(viewport.width - 40, Math.max(40, rotationFeedback.x))
                : rotationFeedback.x
            }px`,
            top: `${Math.max(12, rotationFeedback.y - 44)}px`,
          }}
          className="pointer-events-none absolute z-30 -translate-x-1/2 rounded-lg border border-black/10 bg-[#1b1b1f] px-2 py-1 text-xs font-semibold tabular-nums text-white shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
        >
          {rotationFeedback.label}
        </div>
      )}

      <InlineEditors
        textDraft={textDraft}
        noteDraft={noteDraft}
        editingNote={editingNote}
        editingText={editingText}
        textInputRef={textInputRef}
        noteInputRef={noteInputRef}
        styleProps={styleProps}
        zoom={zoom}
        pan={pan}
        onChangeTextDraft={(value) =>
          setTextDraft((prev) => ({ ...prev, value }))
        }
        onChangeNoteDraft={(value) =>
          setNoteDraft((prev) => ({ ...prev, value }))
        }
        onCommitTextDraft={commitTextDraft}
        onCancelTextDraft={() => setTextDraft(null)}
        onCommitNoteDraft={commitNoteDraft}
      />
    </div>
  )
}
