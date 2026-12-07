import { useEffect, useRef, useState } from 'react'
import {
  adjustArrowHandleTo,
  createShapeDraft,
  finalizeNoteDraft,
  formatSignedDegrees,
  moveElementBy,
  resizeElementTo,
  rotateElementTo,
  updateDrawDraft,
} from '../utils/elementTransforms'
import {
  getElementBounds,
  getElementCenter,
  hitTestElement,
  hitTestResizeHandle,
  isElbowHorizontal,
} from '../utils/geometry'
import { useInlineDrafts } from './useInlineDrafts'
import { useViewportNavigation } from './useViewportNavigation'

const HANDLE_BASE_DEG = {
  e: 0,
  se: 45,
  s: 90,
  sw: 135,
  w: 180,
  nw: 225,
  n: 270,
  ne: 315,
}

const CURSOR_STEPS = ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize']

function getHandleCursor(handle, angle = 0, el = null) {
  if (handle === 'rotate' || handle === 'arrow-start' || handle === 'arrow-end') {
    return 'grab'
  }
  if (handle === 'curve' || handle === 'elbow-start' || handle === 'elbow-end') {
    if (el?.arrowType === 'elbow') {
      const horiz = isElbowHorizontal(el)
      const effective =
        handle === 'curve' ? (horiz ? 'e' : 'n') : horiz ? 'n' : 'e'
      const deg = (((HANDLE_BASE_DEG[effective] + (angle * 180) / Math.PI) % 180) + 180) % 180
      return CURSOR_STEPS[Math.round(deg / 45) % 4]
    }
    return 'grab'
  }
  const base = HANDLE_BASE_DEG[handle]
  if (base === undefined) return 'default'
  const deg = (((base + (angle * 180) / Math.PI) % 180) + 180) % 180
  return CURSOR_STEPS[Math.round(deg / 45) % 4]
}

function eraseElementAt(list, wx, wy) {
  const hitIndex = [...list].reverse().findIndex((el) => hitTestElement(el, wx, wy))
  if (hitIndex === -1) return null
  const targetIndex = list.length - 1 - hitIndex
  return list.filter((_, idx) => idx !== targetIndex)
}

export function useCanvasInteractions({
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
}) {
  const interactionRef = useRef(null)
  const [draftElement, setDraftElement] = useState(null)
  const [isPanning, setIsPanning] = useState(false)
  const [hoverCursor, setHoverCursor] = useState(null)
  const [laserSegments, setLaserSegments] = useState([])
  const [laserTip, setLaserTip] = useState(null)
  const [rotationFeedback, setRotationFeedback] = useState(null)

  useEffect(() => {
    if (laserSegments.length === 0) return
    const timer = setInterval(() => {
      const cutoff = Date.now() - 900
      setLaserSegments((prev) => prev.filter((seg) => seg.createdAt > cutoff))
    }, 100)
    return () => clearInterval(timer)
  }, [laserSegments.length])

  const {
    textInputRef,
    noteInputRef,
    suppressNextPointerDownRef,
    textDraft,
    noteDraft,
    setTextDraft,
    setNoteDraft,
    commitTextDraft,
    commitNoteDraft,
  } = useInlineDrafts({
    elements,
    styleProps,
    onSelectElement,
    onCommitElements,
    onAutoSwitchToSelect,
  })

  const { spacePressed, screenToWorld } = useViewportNavigation({
    canvasRef,
    pan,
    zoom,
    isTyping: Boolean(textDraft || noteDraft),
    onPanChange,
    onZoomChange,
  })

  const handlePointerDown = (event) => {
    if (suppressNextPointerDownRef.current) {
      suppressNextPointerDownRef.current = false
      return
    }
    if (textDraft) return commitTextDraft()
    if (noteDraft) return commitNoteDraft()

    const canvas = canvasRef.current
    if (!canvas) return
    const { x: wx, y: wy, sx, sy } = screenToWorld(event.clientX, event.clientY)

    if (activeTool === 'hand' || spacePressed || event.button === 1) {
      canvas.setPointerCapture(event.pointerId)
      setIsPanning(true)
      interactionRef.current = {
        mode: 'pan',
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      }
      return
    }

    if (event.pointerType === 'mouse' && event.button !== 0) return

    if (activeTool === 'laser') {
      canvas.setPointerCapture(event.pointerId)
      setLaserTip({ x: wx, y: wy })
      interactionRef.current = {
        mode: 'laser',
        pts: [{ x: wx, y: wy }],
        lastMid: { x: wx, y: wy },
      }
      return
    }

    if (activeTool === 'text') {
      const existing = [...elements]
        .reverse()
        .find((el) => el.type === 'text' && hitTestElement(el, wx, wy))
      if (existing) {
        onSelectElement(existing.id)
        setTextDraft({ id: existing.id, wx: existing.x, wy: existing.y, value: existing.text || '' })
      } else {
        onSelectElement(null)
        setTextDraft({ wx, wy, value: '' })
      }
      return
    }

    if (activeTool === 'eraser') {
      canvas.setPointerCapture(event.pointerId)
      const next = eraseElementAt(elements, wx, wy)
      if (next) onChangeElements(next)
      interactionRef.current = {
        mode: 'erase',
        working: next ?? elements,
        erased: Boolean(next),
      }
      onSelectElement(null)
      return
    }

    if (activeTool === 'select') {
      const currentSelected = elements.find((el) => el.id === selectedId)
      const handle = currentSelected ? hitTestResizeHandle(currentSelected, wx, wy, zoom) : null
      if (currentSelected && handle === 'rotate') {
        canvas.setPointerCapture(event.pointerId)
        const { cx, cy } = getElementCenter(currentSelected)
        const initialAngle = currentSelected.angle || 0
        setHoverCursor('grabbing')
        setRotationFeedback({
          x: sx,
          y: sy,
          label: formatSignedDegrees(initialAngle),
        })
        interactionRef.current = {
          mode: 'rotate',
          elementId: currentSelected.id,
          cx,
          cy,
          prevPointerAngle: Math.atan2(wy - cy, wx - cx),
          rawAngle: initialAngle,
          moved: false,
        }
        return
      }

      if (
        currentSelected &&
        (handle === 'arrow-start' ||
          handle === 'arrow-end' ||
          handle === 'curve' ||
          handle === 'elbow-start' ||
          handle === 'elbow-end')
      ) {
        canvas.setPointerCapture(event.pointerId)
        setHoverCursor(
          currentSelected.arrowType === 'elbow' &&
            (handle === 'curve' || handle === 'elbow-start' || handle === 'elbow-end')
            ? getHandleCursor(handle, currentSelected.angle, currentSelected)
            : 'grabbing',
        )
        interactionRef.current = {
          mode: 'curve',
          handle,
          elementId: currentSelected.id,
          initialEl: currentSelected,
          moved: false,
        }
        return
      }

      if (currentSelected && handle) {
        canvas.setPointerCapture(event.pointerId)
        setHoverCursor(getHandleCursor(handle, currentSelected.angle))
        interactionRef.current = {
          mode: 'resize',
          handle,
          elementId: currentSelected.id,
          initialBounds: getElementBounds(currentSelected),
          initialEl: currentSelected,
          moved: false,
        }
        return
      }

      const hit = [...elements].reverse().find((el) => hitTestElement(el, wx, wy))
      if (hit) {
        onSelectElement(hit.id)
        canvas.setPointerCapture(event.pointerId)
        interactionRef.current = {
          mode: 'move',
          elementId: hit.id,
          startX: wx,
          startY: wy,
          initialEl: hit,
          moved: false,
        }
      } else {
        onSelectElement(null)
      }
      return
    }

    canvas.setPointerCapture(event.pointerId)
    onSelectElement(null)
    const draft = createShapeDraft(activeTool, wx, wy, styleProps)
    setDraftElement(draft)
    interactionRef.current = { mode: 'draw', startX: wx, startY: wy, draft }
  }

  const handlePointerMove = (event) => {
    const interaction = interactionRef.current
    if (!interaction) {
      if (activeTool === 'laser' && !spacePressed && canvasRef.current) {
        const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)
        setLaserTip({ x: wx, y: wy })
      } else if (activeTool === 'select' && !spacePressed && canvasRef.current) {
        const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)
        const currentSelected = elements.find((el) => el.id === selectedId)
        const handle = currentSelected
          ? hitTestResizeHandle(currentSelected, wx, wy, zoom)
          : null
        const nextCursor = handle
          ? getHandleCursor(handle, currentSelected.angle, currentSelected)
          : elements.some((el) => hitTestElement(el, wx, wy))
            ? 'move'
            : null
        setHoverCursor((prev) => (prev === nextCursor ? prev : nextCursor))
      } else if (hoverCursor !== null) {
        setHoverCursor(null)
      }
      return
    }

    if (interaction.mode === 'pan') {
      onPanChange({
        x: interaction.startPanX + (event.clientX - interaction.startClientX),
        y: interaction.startPanY + (event.clientY - interaction.startClientY),
      })
      return
    }

    const { x: wx, y: wy, sx, sy } = screenToWorld(event.clientX, event.clientY)

    if (interaction.mode === 'laser') {
      const samples = event.nativeEvent?.getCoalescedEvents?.() ?? [event]
      const minStep = 2 / Math.max(0.25, zoom)
      const added = []
      const now = Date.now()

      for (const sample of samples) {
        const pt = screenToWorld(sample.clientX, sample.clientY)
        const prev = interaction.pts[interaction.pts.length - 1]
        if (Math.hypot(pt.x - prev.x, pt.y - prev.y) < minStep) continue

        const nextMid = {
          x: (prev.x + pt.x) / 2,
          y: (prev.y + pt.y) / 2,
        }
        const d =
          interaction.pts.length === 1
            ? `M ${prev.x} ${prev.y} L ${nextMid.x} ${nextMid.y}`
            : `M ${interaction.lastMid.x} ${interaction.lastMid.y} Q ${prev.x} ${prev.y} ${nextMid.x} ${nextMid.y}`

        added.push({ id: crypto.randomUUID(), d, createdAt: now })
        interaction.lastMid = nextMid
        interaction.pts.push({ x: pt.x, y: pt.y })
      }

      setLaserTip({ x: wx, y: wy })
      if (added.length > 0) {
        setLaserSegments((prev) => [...prev, ...added])
      }
      return
    }

    if (interaction.mode === 'erase') {
      const next = eraseElementAt(interaction.working, wx, wy)
      if (next) {
        interaction.working = next
        interaction.erased = true
        onChangeElements(next)
      }
      return
    }

    if (interaction.mode === 'move') {
      const dx = wx - interaction.startX
      const dy = wy - interaction.startY
      if (Math.hypot(dx, dy) > 1) interaction.moved = true
      onChangeElements((prev) =>
        prev.map((el) =>
          el.id === interaction.elementId ? moveElementBy(interaction.initialEl, dx, dy) : el,
        ),
      )
      return
    }

    if (interaction.mode === 'rotate') {
      interaction.moved = true
      const nextAngle = rotateElementTo(interaction, wx, wy, event.shiftKey)
      setRotationFeedback({
        x: sx,
        y: sy,
        label: formatSignedDegrees(nextAngle),
      })
      onChangeElements((prev) =>
        prev.map((el) =>
          el.id === interaction.elementId ? { ...el, angle: nextAngle } : el,
        ),
      )
      return
    }

    if (interaction.mode === 'curve') {
      interaction.moved = true
      onChangeElements((prev) =>
        prev.map((el) =>
          el.id === interaction.elementId
            ? adjustArrowHandleTo(interaction.initialEl, interaction.handle, wx, wy)
            : el,
        ),
      )
      return
    }

    if (interaction.mode === 'resize') {
      interaction.moved = true
      onChangeElements((prev) =>
        prev.map((el) =>
          el.id === interaction.elementId ? resizeElementTo(interaction, wx, wy) : el,
        ),
      )
      return
    }

    if (interaction.mode === 'draw') {
      const updated = updateDrawDraft(
        interaction.draft,
        interaction.startX,
        interaction.startY,
        wx,
        wy,
        event.shiftKey,
      )
      interaction.draft = updated
      setDraftElement(updated)
    }
  }

  const handlePointerUp = (event) => {
    const interaction = interactionRef.current
    if (!interaction) return

    const canvas = canvasRef.current
    if (canvas && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId)
    }
    interactionRef.current = null

    if (interaction.mode === 'pan') return setIsPanning(false)
    if (interaction.mode === 'laser') {
      if (interaction.pts.length >= 2) {
        const last = interaction.pts[interaction.pts.length - 1]
        const d = `M ${interaction.lastMid.x} ${interaction.lastMid.y} L ${last.x} ${last.y}`
        setLaserSegments((prev) => [
          ...prev,
          { id: crypto.randomUUID(), d, createdAt: Date.now() },
        ])
      }
      return
    }
    if (interaction.mode === 'erase') {
      if (interaction.erased) onCommitElements(interaction.working)
      return
    }
    if (
      interaction.mode === 'move' ||
      interaction.mode === 'resize' ||
      interaction.mode === 'rotate' ||
      interaction.mode === 'curve'
    ) {
      if (
        interaction.mode === 'rotate' ||
        (interaction.mode === 'curve' &&
          (interaction.initialEl?.arrowType !== 'elbow' ||
            interaction.handle === 'arrow-start' ||
            interaction.handle === 'arrow-end'))
      ) {
        setHoverCursor('grab')
      }
      if (interaction.mode === 'rotate') setRotationFeedback(null)
      if (interaction.moved) onCommitElements(elements)
      return
    }

    if (interaction.mode === 'draw') {
      const finished = interaction.draft
      setDraftElement(null)

      if (finished.type === 'note') {
        const finalNote = finalizeNoteDraft(finished)
        onCommitElements([...elements, finalNote])
        onAutoSwitchToSelect(finalNote.id)
        setNoteDraft({ id: finalNote.id, value: '' })
        return
      }

      const isTinyShape =
        finished.type !== 'pen' &&
        Math.abs(finished.width) < 4 &&
        Math.abs(finished.height) < 4
      if (isTinyShape) return

      onCommitElements([...elements, finished])
      if (finished.type !== 'pen') onAutoSwitchToSelect(finished.id)
    }
  }

  const handleDoubleClick = (event) => {
    const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)
    const hit = [...elements]
      .reverse()
      .find(
        (el) => (el.type === 'note' || el.type === 'text') && hitTestElement(el, wx, wy),
      )

    if (hit?.type === 'note') {
      onSelectElement(hit.id)
      setNoteDraft({ id: hit.id, value: hit.text || '' })
      return
    }
    if (hit?.type === 'text') {
      onSelectElement(hit.id)
      setTextDraft({ id: hit.id, wx: hit.x, wy: hit.y, value: hit.text || '' })
      return
    }
    onSelectElement(null)
    setTextDraft({ wx, wy, value: '' })
  }

  const handlePointerLeave = () => {
    if (activeTool === 'laser') setLaserTip(null)
  }

  return {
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
  }
}
