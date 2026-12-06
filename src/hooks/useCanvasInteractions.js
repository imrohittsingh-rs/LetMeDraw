import { useEffect, useRef, useState } from 'react'
import { MIN_NOTE_HEIGHT, MIN_NOTE_WIDTH } from '../constants/canvasDefaults'
import {
  getElementBounds,
  hitTestElement,
  hitTestResizeHandle,
  normalizeRect,
} from '../utils/geometry'
import { measureTextBox } from '../utils/textUtils'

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
  const textInputRef = useRef(null)
  const noteInputRef = useRef(null)
  const interactionRef = useRef(null)
  const suppressNextPointerDownRef = useRef(false)

  const [draftElement, setDraftElement] = useState(null)
  const [textDraft, setTextDraft] = useState(null)
  const [noteDraft, setNoteDraft] = useState(null)
  const [spacePressed, setSpacePressed] = useState(false)
  const [isPanning, setIsPanning] = useState(false)

  // Track Spacebar for temporary pan
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.code === 'Space' &&
        !textDraft &&
        !noteDraft &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        setSpacePressed(true)
      }
    }
    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        setSpacePressed(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [noteDraft, textDraft])

  // Focus inline textarea when typing starts
  useEffect(() => {
    if (textDraft && textInputRef.current) {
      textInputRef.current.focus()
    }
  }, [textDraft])

  useEffect(() => {
    if (noteDraft && noteInputRef.current) {
      noteInputRef.current.focus()
    }
  }, [noteDraft])

  // Intercept wheel zoom/pan natively with { passive: false } so Ctrl+wheel / pinch
  // never zooms the browser window, sidebar, or top toolbars
  useEffect(() => {
    const handleWheel = (event) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        const canvas = canvasRef.current
        if (!canvas) return
        const rect = canvas.getBoundingClientRect()
        const sx = event.clientX - rect.left
        const sy = event.clientY - rect.top
        const factor = event.deltaY < 0 ? 1.08 : 0.92
        const nextZoom = Math.min(4, Math.max(0.25, zoom * factor))
        const wx = (sx - pan.x) / zoom
        const wy = (sy - pan.y) / zoom
        onZoomChange(nextZoom)
        onPanChange({
          x: sx - wx * nextZoom,
          y: sy - wy * nextZoom,
        })
        return
      }

      if (event.target === canvasRef.current) {
        onPanChange((prev) => ({
          x: prev.x - event.deltaX,
          y: prev.y - event.deltaY,
        }))
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: false })
    return () => window.removeEventListener('wheel', handleWheel)
  }, [canvasRef, onPanChange, onZoomChange, pan.x, pan.y, zoom])

  const screenToWorld = (clientX, clientY) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
      sx: clientX - rect.left,
      sy: clientY - rect.top,
    }
  }

  const commitTextDraft = () => {
    if (!textDraft) return
    suppressNextPointerDownRef.current = true
    setTimeout(() => {
      suppressNextPointerDownRef.current = false
    }, 0)

    const trimmed = textDraft.value.trim()
    if (textDraft.id) {
      if (!trimmed) {
        onCommitElements(elements.filter((el) => el.id !== textDraft.id))
        onSelectElement(null)
      } else {
        onCommitElements(
          elements.map((el) => {
            if (el.id !== textDraft.id) return el
            const { width, height } = measureTextBox(textDraft.value, el)
            return { ...el, text: textDraft.value, width, height }
          }),
        )
      }
      setTextDraft(null)
      return
    }

    if (trimmed) {
      const { width, height } = measureTextBox(textDraft.value, styleProps)
      const newElement = {
        id: crypto.randomUUID(),
        type: 'text',
        x: textDraft.wx,
        y: textDraft.wy,
        width,
        height,
        text: textDraft.value,
        seed: Math.floor(Math.random() * 100000),
        ...styleProps,
      }
      onCommitElements([...elements, newElement])
      onAutoSwitchToSelect(newElement.id)
    }
    setTextDraft(null)
  }

  const commitNoteDraft = () => {
    if (!noteDraft) return
    const target = elements.find((el) => el.id === noteDraft.id)
    if (target && target.text !== noteDraft.value) {
      onCommitElements(
        elements.map((el) =>
          el.id === noteDraft.id ? { ...el, text: noteDraft.value } : el,
        ),
      )
    }
    setNoteDraft(null)
  }

  const handlePointerDown = (event) => {
    if (suppressNextPointerDownRef.current) {
      suppressNextPointerDownRef.current = false
      return
    }
    if (textDraft) {
      commitTextDraft()
      return
    }
    if (noteDraft) {
      commitNoteDraft()
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return

    const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)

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

    if (activeTool === 'text') {
      const existingText = [...elements]
        .reverse()
        .find((el) => el.type === 'text' && hitTestElement(el, wx, wy))
      if (existingText) {
        onSelectElement(existingText.id)
        setTextDraft({
          id: existingText.id,
          wx: existingText.x,
          wy: existingText.y,
          value: existingText.text || '',
        })
      } else {
        onSelectElement(null)
        setTextDraft({
          wx,
          wy,
          value: '',
        })
      }
      return
    }

    if (activeTool === 'eraser') {
      canvas.setPointerCapture(event.pointerId)
      const hitIndex = [...elements]
        .reverse()
        .findIndex((el) => hitTestElement(el, wx, wy))
      let working = elements
      let erased = false
      if (hitIndex !== -1) {
        const targetIndex = elements.length - 1 - hitIndex
        working = elements.filter((_, idx) => idx !== targetIndex)
        erased = true
        onChangeElements(working)
      }
      interactionRef.current = {
        mode: 'erase',
        working,
        erased,
      }
      onSelectElement(null)
      return
    }

    if (activeTool === 'select') {
      const currentSelected = elements.find((el) => el.id === selectedId)
      const handle = currentSelected
        ? hitTestResizeHandle(currentSelected, wx, wy)
        : null

      if (currentSelected && handle) {
        canvas.setPointerCapture(event.pointerId)
        const bounds = getElementBounds(currentSelected)
        interactionRef.current = {
          mode: 'resize',
          handle,
          elementId: currentSelected.id,
          initialBounds: bounds,
          initialEl: currentSelected,
          moved: false,
        }
        return
      }

      const hit = [...elements]
        .reverse()
        .find((el) => hitTestElement(el, wx, wy))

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

    const baseElement =
      activeTool === 'note'
        ? {
            id: crypto.randomUUID(),
            type: 'note',
            x: wx,
            y: wy,
            width: 0,
            height: 0,
            text: '',
            dateLabel: formatShortDate(),
            seed: Math.floor(Math.random() * 100000),
            ...styleProps,
            backgroundColor: '#fde272',
            strokeColor: '#1e1e1e',
          }
        : {
            id: crypto.randomUUID(),
            type: activeTool,
            x: wx,
            y: wy,
            width: 0,
            height: 0,
            points: activeTool === 'pen' ? [{ x: wx, y: wy }] : undefined,
            seed: Math.floor(Math.random() * 100000),
            ...styleProps,
          }

    setDraftElement(baseElement)
    interactionRef.current = {
      mode: 'draw',
      startX: wx,
      startY: wy,
      draft: baseElement,
    }
  }

  const handlePointerMove = (event) => {
    const interaction = interactionRef.current
    if (!interaction) return

    if (interaction.mode === 'pan') {
      const dx = event.clientX - interaction.startClientX
      const dy = event.clientY - interaction.startClientY
      onPanChange({
        x: interaction.startPanX + dx,
        y: interaction.startPanY + dy,
      })
      return
    }

    const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)

    if (interaction.mode === 'erase') {
      const hitIndex = [...interaction.working]
        .reverse()
        .findIndex((el) => hitTestElement(el, wx, wy))
      if (hitIndex !== -1) {
        const targetIndex = interaction.working.length - 1 - hitIndex
        interaction.working = interaction.working.filter(
          (_, idx) => idx !== targetIndex,
        )
        interaction.erased = true
        onChangeElements(interaction.working)
      }
      return
    }

    if (interaction.mode === 'move') {
      const dx = wx - interaction.startX
      const dy = wy - interaction.startY
      if (Math.hypot(dx, dy) > 1) {
        interaction.moved = true
      }
      const orig = interaction.initialEl
      onChangeElements((prev) =>
        prev.map((el) => {
          if (el.id !== interaction.elementId) return el
          if (orig.type === 'pen' && orig.points) {
            return {
              ...orig,
              points: orig.points.map((pt) => ({
                x: pt.x + dx,
                y: pt.y + dy,
              })),
            }
          }
          return {
            ...orig,
            x: orig.x + dx,
            y: orig.y + dy,
          }
        }),
      )
      return
    }

    if (interaction.mode === 'resize') {
      interaction.moved = true
      const { initialBounds, handle, elementId, initialEl } = interaction
      const minWidth = initialEl.type === 'note' ? MIN_NOTE_WIDTH : 8
      const minHeight = initialEl.type === 'note' ? MIN_NOTE_HEIGHT : 8
      let { x, y, width, height } = initialBounds

      if (handle.includes('e')) {
        width = Math.max(minWidth, wx - x)
      }
      if (handle.includes('s')) {
        height = Math.max(minHeight, wy - y)
      }
      if (handle.includes('w')) {
        const right = x + width
        x = Math.min(wx, right - minWidth)
        width = right - x
      }
      if (handle.includes('n')) {
        const bottom = y + height
        y = Math.min(wy, bottom - minHeight)
        height = bottom - y
      }

      onChangeElements((prev) =>
        prev.map((el) => {
          if (el.id !== elementId) return el
          if (initialEl.type === 'line' || initialEl.type === 'arrow') {
            const flipX = initialEl.width < 0
            const flipY = initialEl.height < 0
            return {
              ...el,
              x: flipX ? x + width : x,
              y: flipY ? y + height : y,
              width: flipX ? -width : width,
              height: flipY ? -height : height,
            }
          }
          return { ...el, x, y, width, height }
        }),
      )
      return
    }

    if (interaction.mode === 'draw') {
      const { startX, startY, draft } = interaction
      if (draft.type === 'pen') {
        const updated = {
          ...draft,
          points: [...draft.points, { x: wx, y: wy }],
        }
        interaction.draft = updated
        setDraftElement(updated)
        return
      }

      let dx = wx - startX
      let dy = wy - startY

      if (event.shiftKey) {
        if (
          draft.type === 'rectangle' ||
          draft.type === 'diamond' ||
          draft.type === 'circle'
        ) {
          const size = Math.max(Math.abs(dx), Math.abs(dy))
          dx = (dx < 0 ? -1 : 1) * size
          dy = (dy < 0 ? -1 : 1) * size
        } else if (draft.type === 'line' || draft.type === 'arrow') {
          const len = Math.hypot(dx, dy)
          const angle =
            Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
          dx = Math.cos(angle) * len
          dy = Math.sin(angle) * len
        }
      }

      const updated = {
        ...draft,
        width: dx,
        height: dy,
      }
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

    if (interaction.mode === 'pan') {
      setIsPanning(false)
      return
    }

    if (interaction.mode === 'erase') {
      if (interaction.erased) {
        onCommitElements(interaction.working)
      }
      return
    }

    if (interaction.mode === 'move' || interaction.mode === 'resize') {
      if (interaction.moved) {
        onCommitElements(elements)
      }
      return
    }

    if (interaction.mode === 'draw') {
      const finished = interaction.draft
      setDraftElement(null)

      if (finished.type === 'note') {
        const isClick =
          Math.abs(finished.width) < 16 && Math.abs(finished.height) < 16
        const normalized = isClick
          ? {
              x: finished.x - 110,
              y: finished.y - 110,
              width: 220,
              height: 220,
            }
          : normalizeRect(
              finished.x,
              finished.y,
              finished.width,
              finished.height,
            )

        const finalNote = {
          ...finished,
          x: normalized.x,
          y: normalized.y,
          width: Math.max(MIN_NOTE_WIDTH, normalized.width),
          height: Math.max(MIN_NOTE_HEIGHT, normalized.height),
        }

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

      if (finished.type !== 'pen') {
        onAutoSwitchToSelect(finished.id)
      }
    }
  }

  const handleDoubleClick = (event) => {
    const { x: wx, y: wy } = screenToWorld(event.clientX, event.clientY)
    const hit = [...elements]
      .reverse()
      .find(
        (el) =>
          (el.type === 'note' || el.type === 'text') &&
          hitTestElement(el, wx, wy),
      )

    if (hit?.type === 'note') {
      onSelectElement(hit.id)
      setNoteDraft({ id: hit.id, value: hit.text || '' })
      return
    }

    if (hit?.type === 'text') {
      onSelectElement(hit.id)
      setTextDraft({
        id: hit.id,
        wx: hit.x,
        wy: hit.y,
        value: hit.text || '',
      })
      return
    }

    onSelectElement(null)
    setTextDraft({
      wx,
      wy,
      value: '',
    })
  }

  return {
    textInputRef,
    noteInputRef,
    draftElement,
    textDraft,
    noteDraft,
    spacePressed,
    isPanning,
    setTextDraft,
    setNoteDraft,
    commitTextDraft,
    commitNoteDraft,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleDoubleClick,
  }
}
