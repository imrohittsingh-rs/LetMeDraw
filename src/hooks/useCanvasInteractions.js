import { useEffect, useRef, useState } from 'react'
import { DRAW_TOOL_IDS } from '../constants/canvasDefaults'
import {
  adjustArrowHandleTo,
  createShapeDraft,
  finalizeNoteDraft,
  formatSignedDegrees,
  moveElementBy,
  resizeElementTo,
  resizeGroupElements,
  rotateElementTo,
  rotateGroupElements,
  updateDrawDraft,
} from '../utils/elementTransforms'
import {
  elementIntersectsRect,
  getElementBounds,
  getElementCenter,
  getSelectionBounds,
  hitTestElement,
  hitTestGroupResizeHandle,
  hitTestResizeHandle,
  isElbowHorizontal,
  isPointInSelectionBounds,
  normalizeRect,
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

// Maps a resize or arrow handle plus element rotation to the matching CSS resize cursor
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

// Removes the topmost element hit at world point (wx, wy), or returns null if none
function eraseElementAt(list, wx, wy) {
  const hitIndex = [...list].reverse().findIndex((el) => hitTestElement(el, wx, wy))
  if (hitIndex === -1) return null
  const targetIndex = list.length - 1 - hitIndex
  return list.filter((_, idx) => idx !== targetIndex)
}

// Orchestrates canvas pointer interactions: pan, draw, select, marquee, move, resize, rotate, erase, laser
export function useCanvasInteractions({
  canvasRef,
  elements,
  selectedIds,
  activeTool,
  styleProps,
  pan,
  zoom,
  onSelectElements,
  onChangeElements,
  onCommitElements,
  onPanChange,
  onZoomChange,
  onAutoSwitchToSelect,
}) {
  const interactionRef = useRef(null)
  const [draftElement, setDraftElement] = useState(null)
  const [marqueeBox, setMarqueeBox] = useState(null)
  const [groupBoxState, setGroupBoxState] = useState(null)
  const [isPanning, setIsPanning] = useState(false)
  const [hoverCursor, setHoverCursor] = useState(null)
  const [laserSegments, setLaserSegments] = useState([])
  const [laserTip, setLaserTip] = useState(null)
  const [penTip, setPenTip] = useState(null)
  const [eraserTip, setEraserTip] = useState(null)
  const [rotationFeedback, setRotationFeedback] = useState(null)

  const selectedSet = new Set(selectedIds)
  const selectedElements = elements.filter((el) => selectedSet.has(el.id))
  const selectionKey = selectedIds.join('|')
  const activeGroupBox =
    selectedElements.length > 1
      ? groupBoxState?.selectionKey === selectionKey
        ? { bounds: groupBoxState.bounds, angle: groupBoxState.angle }
        : { bounds: getSelectionBounds(selectedElements), angle: 0 }
      : null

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
    onSelectElements,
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

  // Starts panning, laser, text, erasing, selection/marquee, handle drag, or shape drawing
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
        onSelectElements([existing.id])
        setTextDraft({ id: existing.id, wx: existing.x, wy: existing.y, value: existing.text || '' })
      } else {
        onSelectElements([])
        setTextDraft({ wx, wy, value: '' })
      }
      return
    }

    if (activeTool === 'eraser') {
      canvas.setPointerCapture(event.pointerId)
      if (event.pointerType !== 'touch') {
        setEraserTip({ x: wx, y: wy })
      }
      const next = eraseElementAt(elements, wx, wy)
      if (next) onChangeElements(next)
      interactionRef.current = {
        mode: 'erase',
        working: next ?? elements,
        erased: Boolean(next),
      }
      onSelectElements([])
      return
    }

    if (activeTool === 'select') {
      if (selectedElements.length === 1) {
        const currentSelected = selectedElements[0]
        const handle = hitTestResizeHandle(currentSelected, wx, wy, zoom)
        if (handle === 'rotate') {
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
          handle === 'arrow-start' ||
          handle === 'arrow-end' ||
          handle === 'curve' ||
          handle === 'elbow-start' ||
          handle === 'elbow-end'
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

        if (handle) {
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
      } else if (selectedElements.length > 1 && activeGroupBox) {
        const { bounds: groupBounds, angle: groupAngle } = activeGroupBox
        const handle = hitTestGroupResizeHandle(groupBounds, wx, wy, zoom, groupAngle)
        if (handle === 'rotate') {
          canvas.setPointerCapture(event.pointerId)
          const cx = groupBounds.x + groupBounds.width / 2
          const cy = groupBounds.y + groupBounds.height / 2
          setHoverCursor('grabbing')
          setRotationFeedback({
            x: sx,
            y: sy,
            label: formatSignedDegrees(groupAngle),
          })
          interactionRef.current = {
            mode: 'rotate-group',
            selectionKey,
            initialBounds: groupBounds,
            initialAngle: groupAngle,
            initialElements: selectedElements,
            cx,
            cy,
            prevPointerAngle: Math.atan2(wy - cy, wx - cx),
            rawAngle: groupAngle,
            moved: false,
          }
          return
        }

        if (handle) {
          canvas.setPointerCapture(event.pointerId)
          setHoverCursor(getHandleCursor(handle, groupAngle))
          interactionRef.current = {
            mode: 'resize-group',
            handle,
            selectionKey,
            initialBounds: groupBounds,
            groupAngle,
            initialElements: selectedElements,
            moved: false,
          }
          return
        }
      }

      const hit = [...elements].reverse().find((el) => hitTestElement(el, wx, wy))
      if (hit) {
        if (event.shiftKey) {
          if (selectedSet.has(hit.id)) {
            onSelectElements(selectedIds.filter((id) => id !== hit.id))
            return
          }
          const nextIds = [...selectedIds, hit.id]
          const nextSet = new Set(nextIds)
          const nextSelected = elements.filter((el) => nextSet.has(el.id))
          onSelectElements(nextIds)
          canvas.setPointerCapture(event.pointerId)
          interactionRef.current = {
            mode: 'move',
            startX: wx,
            startY: wy,
            initialElements: nextSelected,
            moved: false,
          }
          return
        }

        if (selectedSet.has(hit.id) && selectedElements.length > 1) {
          canvas.setPointerCapture(event.pointerId)
          interactionRef.current = {
            mode: 'move',
            selectionKey,
            startX: wx,
            startY: wy,
            initialElements: selectedElements,
            initialGroupBox: activeGroupBox,
            clickedElementId: hit.id,
            moved: false,
          }
          return
        }

        onSelectElements([hit.id])
        canvas.setPointerCapture(event.pointerId)
        interactionRef.current = {
          mode: 'move',
          startX: wx,
          startY: wy,
          initialElements: [hit],
          moved: false,
        }
        return
      }

      if (
        selectedElements.length > 1 &&
        activeGroupBox &&
        !event.shiftKey &&
        isPointInSelectionBounds(activeGroupBox.bounds, wx, wy, zoom, activeGroupBox.angle)
      ) {
        canvas.setPointerCapture(event.pointerId)
        interactionRef.current = {
          mode: 'move',
          selectionKey,
          startX: wx,
          startY: wy,
          initialElements: selectedElements,
          initialGroupBox: activeGroupBox,
          deselectOnClick: true,
          moved: false,
        }
        return
      }

      canvas.setPointerCapture(event.pointerId)
      const baseSelection = event.shiftKey ? selectedIds : []
      if (!event.shiftKey && selectedIds.length > 0) {
        onSelectElements([])
      }
      setMarqueeBox({ x: wx, y: wy, width: 0, height: 0 })
      interactionRef.current = {
        mode: 'marquee',
        startX: wx,
        startY: wy,
        baseSelection,
        additive: event.shiftKey,
      }
      return
    }

    canvas.setPointerCapture(event.pointerId)
    onSelectElements([])
    if (DRAW_TOOL_IDS.has(activeTool) && event.pointerType !== 'touch') {
      setPenTip({ x: wx, y: wy })
    }
    const draft = createShapeDraft(activeTool, wx, wy, styleProps)
    setDraftElement(draft)
    interactionRef.current = { mode: 'draw', startX: wx, startY: wy, draft }
  }

  // Updates hover cursors, tool tip overlays, or the active drag interaction
  const handlePointerMove = (event) => {
    const interaction = interactionRef.current
    if (!interaction) {
      if (!spacePressed && canvasRef.current) {
        const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)
        const isNonTouch = event.pointerType !== 'touch'
        if (activeTool === 'laser' && isNonTouch) {
          setLaserTip({ x: wx, y: wy })
        } else if (activeTool === 'eraser' && isNonTouch) {
          setEraserTip({ x: wx, y: wy })
        } else if (DRAW_TOOL_IDS.has(activeTool) && isNonTouch) {
          setPenTip({ x: wx, y: wy })
        } else if (activeTool === 'select') {
          let nextCursor = null
          if (selectedElements.length === 1) {
            const currentSelected = selectedElements[0]
            const handle = hitTestResizeHandle(currentSelected, wx, wy, zoom)
            nextCursor = handle
              ? getHandleCursor(handle, currentSelected.angle, currentSelected)
              : elements.some((el) => hitTestElement(el, wx, wy))
                ? 'move'
                : null
          } else if (selectedElements.length > 1 && activeGroupBox) {
            const { bounds: groupBounds, angle: groupAngle } = activeGroupBox
            const handle = hitTestGroupResizeHandle(groupBounds, wx, wy, zoom, groupAngle)
            nextCursor = handle
              ? getHandleCursor(handle, groupAngle)
              : elements.some((el) => hitTestElement(el, wx, wy)) ||
                  isPointInSelectionBounds(groupBounds, wx, wy, zoom, groupAngle)
                ? 'move'
                : null
          } else if (elements.some((el) => hitTestElement(el, wx, wy))) {
            nextCursor = 'move'
          }
          setHoverCursor((prev) => (prev === nextCursor ? prev : nextCursor))
        }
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
      if (event.pointerType !== 'touch') {
        setEraserTip({ x: wx, y: wy })
      }
      const next = eraseElementAt(interaction.working, wx, wy)
      if (next) {
        interaction.working = next
        interaction.erased = true
        onChangeElements(next)
      }
      return
    }

    if (interaction.mode === 'marquee') {
      const rect = normalizeRect(
        interaction.startX,
        interaction.startY,
        wx - interaction.startX,
        wy - interaction.startY,
      )
      setMarqueeBox(rect)
      const hitIds = elements
        .filter((el) => elementIntersectsRect(el, rect))
        .map((el) => el.id)
      if (interaction.additive) {
        const nextSet = new Set([...interaction.baseSelection, ...hitIds])
        onSelectElements(elements.filter((el) => nextSet.has(el.id)).map((el) => el.id))
      } else {
        onSelectElements(hitIds)
      }
      return
    }

    if (interaction.mode === 'move') {
      const dx = wx - interaction.startX
      const dy = wy - interaction.startY
      if (Math.hypot(dx, dy) > 1) interaction.moved = true
      const movedById = new Map(
        interaction.initialElements.map((el) => [el.id, moveElementBy(el, dx, dy)]),
      )
      if (interaction.initialGroupBox?.angle) {
        setGroupBoxState({
          selectionKey: interaction.selectionKey,
          bounds: {
            ...interaction.initialGroupBox.bounds,
            x: interaction.initialGroupBox.bounds.x + dx,
            y: interaction.initialGroupBox.bounds.y + dy,
          },
          angle: interaction.initialGroupBox.angle,
        })
      }
      onChangeElements((prev) => prev.map((el) => movedById.get(el.id) ?? el))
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

    if (interaction.mode === 'rotate-group') {
      interaction.moved = true
      const nextAngle = rotateElementTo(interaction, wx, wy, event.shiftKey)
      const deltaAngle = nextAngle - interaction.initialAngle
      setRotationFeedback({
        x: sx,
        y: sy,
        label: formatSignedDegrees(nextAngle),
      })
      setGroupBoxState({
        selectionKey: interaction.selectionKey,
        bounds: interaction.initialBounds,
        angle: nextAngle,
      })
      const rotatedById = new Map(
        rotateGroupElements(
          interaction.initialElements,
          { x: interaction.cx, y: interaction.cy },
          deltaAngle,
        ).map((el) => [el.id, el]),
      )
      onChangeElements((prev) => prev.map((el) => rotatedById.get(el.id) ?? el))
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

    if (interaction.mode === 'resize-group') {
      interaction.moved = true
      const { elements: resizedEls, nextBounds } = resizeGroupElements(
        interaction.initialBounds,
        interaction.handle,
        interaction.initialElements,
        wx,
        wy,
        event.shiftKey,
        interaction.groupAngle,
      )
      if (interaction.groupAngle) {
        setGroupBoxState({
          selectionKey: interaction.selectionKey,
          bounds: nextBounds,
          angle: interaction.groupAngle,
        })
      }
      const resizedById = new Map(resizedEls.map((el) => [el.id, el]))
      onChangeElements((prev) => prev.map((el) => resizedById.get(el.id) ?? el))
      return
    }

    if (interaction.mode === 'draw') {
      if (DRAW_TOOL_IDS.has(activeTool) && event.pointerType !== 'touch') {
        setPenTip({ x: wx, y: wy })
      }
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

  // Finalizes the active interaction and commits element changes to history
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
      if (event.pointerType === 'touch') setLaserTip(null)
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
      if (event.pointerType === 'touch') setEraserTip(null)
      if (interaction.erased) onCommitElements(interaction.working)
      return
    }
    if (interaction.mode === 'marquee') {
      setMarqueeBox(null)
      return
    }
    if (
      interaction.mode === 'move' ||
      interaction.mode === 'resize' ||
      interaction.mode === 'resize-group' ||
      interaction.mode === 'rotate' ||
      interaction.mode === 'rotate-group' ||
      interaction.mode === 'curve'
    ) {
      if (
        interaction.mode === 'rotate' ||
        interaction.mode === 'rotate-group' ||
        (interaction.mode === 'curve' &&
          (interaction.initialEl?.arrowType !== 'elbow' ||
            interaction.handle === 'arrow-start' ||
            interaction.handle === 'arrow-end'))
      ) {
        setHoverCursor('grab')
      }
      if (interaction.mode === 'rotate' || interaction.mode === 'rotate-group') {
        setRotationFeedback(null)
      }
      if (interaction.mode === 'move' && !interaction.moved) {
        if (interaction.clickedElementId) {
          onSelectElements([interaction.clickedElementId])
        } else if (interaction.deselectOnClick) {
          onSelectElements([])
        }
      }
      if (interaction.moved) onCommitElements(elements)
      return
    }

    if (interaction.mode === 'draw') {
      if (event.pointerType === 'touch') setPenTip(null)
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

  // Opens inline text or sticky-note editing on double-click (disabled for pen and utility tools)
  const handleDoubleClick = (event) => {
    if (
      DRAW_TOOL_IDS.has(activeTool) ||
      activeTool === 'eraser' ||
      activeTool === 'laser' ||
      activeTool === 'hand'
    ) {
      return
    }
    const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)
    const hit = [...elements]
      .reverse()
      .find(
        (el) => (el.type === 'note' || el.type === 'text') && hitTestElement(el, wx, wy),
      )

    if (hit?.type === 'note') {
      onSelectElements([hit.id])
      setNoteDraft({ id: hit.id, value: hit.text || '' })
      return
    }
    if (hit?.type === 'text') {
      onSelectElements([hit.id])
      setTextDraft({ id: hit.id, wx: hit.x, wy: hit.y, value: hit.text || '' })
      return
    }
    onSelectElements([])
    setTextDraft({ wx, wy, value: '' })
  }

  // Clears floating tool tip overlays when the pointer leaves the canvas
  const handlePointerLeave = () => {
    if (activeTool === 'laser') setLaserTip(null)
    setPenTip(null)
    setEraserTip(null)
  }

  return {
    textInputRef,
    noteInputRef,
    draftElement,
    marqueeBox,
    groupBox: activeGroupBox,
    textDraft,
    noteDraft,
    spacePressed,
    isPanning,
    hoverCursor,
    laserSegments,
    laserTip,
    penTip,
    eraserTip,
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
