import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BottomControls } from './components/BottomControls'
import { IconPicker } from './components/IconPicker'
import { MobileControls } from './components/MobileControls'
import { PropertiesPanel } from './components/PropertiesPanel'
import { ShapePicker } from './components/ShapePicker'
import { TopMenu } from './components/TopMenu'
import { TopToolbar } from './components/TopToolbar'
import { WhiteboardCanvas } from './components/WhiteboardCanvas'
import {
  DEFAULT_DRAW_STYLES,
  DEFAULT_STYLE,
  DRAW_TOOL_IDS,
  MAX_HISTORY_STEPS,
} from './constants/canvasDefaults'
import { SHAPE_IDS } from './constants/shapesCatalog'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { loadCanvasState, saveCanvasState } from './utils/canvasStorage'
import { buildIconDataUrl } from './utils/iconSvg'
import { measureTextBox } from './utils/textUtils'

const INHERITED_STYLE_KEYS = [
  'strokeColor',
  'fillStyle',
  'arrowType',
  'strokeWidth',
  'strokeStyle',
  'sloppiness',
  'edges',
  'opacity',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'textAlign',
]

const PROPERTY_TOOLS = new Set([
  ...SHAPE_IDS,
  'arrow',
  'line',
  ...DRAW_TOOL_IDS,
  'text',
  'note',
])

export function App() {
  const canvasApiRef = useRef(null)
  const imageInputRef = useRef(null)

  const [initialCanvasState] = useState(loadCanvasState)

  const [activeTool, setActiveTool] = useState('pen')
  const [defaultStyle, setDefaultStyle] = useState(DEFAULT_STYLE)
  const [drawStyles, setDrawStyles] = useState(DEFAULT_DRAW_STYLES)
  const [showGrid, setShowGrid] = useState(initialCanvasState.showGrid)
  const [iconPickerOpen, setIconPickerOpen] = useState(false)
  const [shapePickerOpen, setShapePickerOpen] = useState(false)
  const [toolLocked, setToolLocked] = useState(false)

  const [elements, setElements] = useState(initialCanvasState.elements) // Current canvas elements
  const [selectedIds, setSelectedIds] = useState([])

  const [history, setHistory] = useState([initialCanvasState.elements]) // Array containing previous canvas states
  const [historyIndex, setHistoryIndex] = useState(0) // Points to the currently active history state

  const [pan, setPan] = useState(initialCanvasState.pan)
  const [zoom, setZoom] = useState(initialCanvasState.zoom)

  const latestCanvasStateRef = useRef({
    elements,
    pan,
    zoom,
    showGrid,
  })

  useEffect(() => {
    const next = { elements, pan, zoom, showGrid }
    latestCanvasStateRef.current = next
    const timer = setTimeout(() => {
      saveCanvasState(next)
    }, 250)
    return () => clearTimeout(timer)
  }, [elements, pan, zoom, showGrid])

  useEffect(() => {
    const flushSave = () => {
      saveCanvasState(latestCanvasStateRef.current)
    }
    window.addEventListener('pagehide', flushSave)
    window.addEventListener('beforeunload', flushSave)
    return () => {
      window.removeEventListener('pagehide', flushSave)
      window.removeEventListener('beforeunload', flushSave)
    }
  }, [])

  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const selectedElements = useMemo(
    () => elements.filter((el) => selectedSet.has(el.id)),
    [elements, selectedSet],
  )

  const hasSelection = selectedElements.length > 0
  const primarySelected = selectedElements[0] ?? null

  const isTextMode = hasSelection
    ? selectedElements.every((el) => el.type === 'text')
    : activeTool === 'text'

  const isArrowMode = hasSelection
    ? selectedElements.every((el) => el.type === 'arrow')
    : activeTool === 'arrow'

  const isLineMode = hasSelection
    ? selectedElements.every((el) => el.type === 'line')
    : activeTool === 'line'

  const isDrawMode = hasSelection
    ? selectedElements.every((el) => el.type === 'pen')
    : DRAW_TOOL_IDS.has(activeTool)

  const isIconMode = hasSelection && selectedElements.every((el) => el.isIcon)

  // memoize the active style props
  const activeStyleProps = useMemo(() => {
    if (!primarySelected) {
      const drawOverride = DRAW_TOOL_IDS.has(activeTool)
        ? drawStyles[activeTool]
        : null
      return {
        ...defaultStyle,
        ...drawOverride,
        backgroundColor: isTextMode
          ? defaultStyle.textBackgroundColor
          : defaultStyle.backgroundColor,
      }
    }
    const resolved = {
      backgroundColor:
        primarySelected.backgroundColor ??
        (primarySelected.type === 'text'
          ? defaultStyle.textBackgroundColor
          : primarySelected.isIcon
            ? 'transparent'
            : defaultStyle.backgroundColor),
      textBackgroundColor: defaultStyle.textBackgroundColor,
    }
    for (const key of INHERITED_STYLE_KEYS) {
      resolved[key] = primarySelected[key] ?? defaultStyle[key]
    }
    return resolved
  }, [activeTool, defaultStyle, drawStyles, isTextMode, primarySelected])

  // Save current state to history and clear future history if necessary
  const commitElements = useCallback(
    (nextElements) => {
      setElements(nextElements)
      setHistory((prevHistory) => {
        const sliced = prevHistory.slice(0, historyIndex + 1)
        const updated = [...sliced, nextElements]
        if (updated.length > MAX_HISTORY_STEPS) {
          updated.shift()
        }
        setHistoryIndex(updated.length - 1)
        return updated
      })
    },
    [historyIndex],
  )

  // Handle undo operation
  const handleUndo = useCallback(() => {
    if (!canUndo) return
    const nextIdx = historyIndex - 1
    setHistoryIndex(nextIdx)
    setElements(history[nextIdx])
    setSelectedIds([])
  }, [canUndo, history, historyIndex])

  // Handle redo operation
  const handleRedo = useCallback(() => {
    if (!canRedo) return
    const nextIdx = historyIndex + 1
    setHistoryIndex(nextIdx)
    setElements(history[nextIdx])
    setSelectedIds([])
  }, [canRedo, history, historyIndex])

  const handleUpdateStyle = useCallback(
    (patch) => {
      const activeDrawKey =
        primarySelected?.type === 'pen'
          ? primarySelected.penType || 'pen'
          : DRAW_TOOL_IDS.has(activeTool)
            ? activeTool
            : null
      if (activeDrawKey) {
        setDrawStyles((prev) => ({
          ...prev,
          [activeDrawKey]: { ...prev[activeDrawKey], ...patch },
        }))
      }
      if (activeDrawKey !== 'highlighter') {
        setDefaultStyle((prev) => {
          if (isTextMode && 'backgroundColor' in patch) {
            const { backgroundColor, ...rest } = patch
            return { ...prev, ...rest, textBackgroundColor: backgroundColor }
          }
          if (isIconMode && 'backgroundColor' in patch) {
            const { backgroundColor: _ignored, ...rest } = patch
            return { ...prev, ...rest }
          }
          return { ...prev, ...patch }
        })
      }
      if (!hasSelection) return
      const nextElements = elements.map((el) => {
        if (!selectedSet.has(el.id)) return el
        const updated = { ...el, ...patch }
        if (el.isIcon && 'strokeColor' in patch && el.iconBody) {
          updated.src = buildIconDataUrl({
            iconBody: el.iconBody,
            iconViewBox: el.iconViewBox,
            width: updated.width,
            height: updated.height,
            strokeColor: updated.strokeColor,
          })
        }
        if (el.type === 'arrow' && 'arrowType' in patch) {
          updated.bendOffset = null
          updated.elbowOffset = null
          updated.elbowAxis = null
          if (patch.arrowType === 'sharp') {
            updated.curveOffset = null
          }
        }
        if (el.type === 'text') {
          const { width, height } = measureTextBox(updated.text || '', updated)
          return { ...updated, width, height }
        }
        return updated
      })
      commitElements(nextElements)
    },
    [
      activeTool,
      commitElements,
      elements,
      hasSelection,
      isIconMode,
      isTextMode,
      primarySelected,
      selectedSet,
    ],
  )

  const handleLayerAction = useCallback(
    (action) => {
      if (!hasSelection) return
      const copy = [...elements]

      if (action === 'back') {
        const selected = copy.filter((el) => selectedSet.has(el.id))
        const unselected = copy.filter((el) => !selectedSet.has(el.id))
        commitElements([...selected, ...unselected])
        return
      }
      if (action === 'front') {
        const selected = copy.filter((el) => selectedSet.has(el.id))
        const unselected = copy.filter((el) => !selectedSet.has(el.id))
        commitElements([...unselected, ...selected])
        return
      }
      if (action === 'backward') {
        for (let i = 1; i < copy.length; i++) {
          if (selectedSet.has(copy[i].id) && !selectedSet.has(copy[i - 1].id)) {
            ;[copy[i - 1], copy[i]] = [copy[i], copy[i - 1]]
          }
        }
        commitElements(copy)
        return
      }
      if (action === 'forward') {
        for (let i = copy.length - 2; i >= 0; i--) {
          if (selectedSet.has(copy[i].id) && !selectedSet.has(copy[i + 1].id)) {
            ;[copy[i], copy[i + 1]] = [copy[i + 1], copy[i]]
          }
        }
        commitElements(copy)
      }
    },
    [commitElements, elements, hasSelection, selectedSet],
  )

  const handleDeleteSelected = useCallback(() => {
    if (!hasSelection) return
    commitElements(elements.filter((el) => !selectedSet.has(el.id)))
    setSelectedIds([])
  }, [commitElements, elements, hasSelection, selectedSet])

  const handleDuplicateSelected = useCallback(() => {
    if (!hasSelection) return
    const clones = selectedElements.map((el) => ({
      ...el,
      id: crypto.randomUUID(),
      x: el.x + 20,
      y: el.y + 20,
      points: el.points?.map((pt) => ({
        x: pt.x + 20,
        y: pt.y + 20,
      })),
      seed: Math.floor(Math.random() * 100000),
    }))
    commitElements([...elements, ...clones])
    setSelectedIds(clones.map((c) => c.id))
  }, [commitElements, elements, hasSelection, selectedElements])

  const handleClearCanvas = useCallback(() => {
    if (elements.length === 0) return
    commitElements([])
    setSelectedIds([])
  }, [commitElements, elements.length])

  const handleSelectAll = useCallback(() => {
    if (elements.length === 0) return
    setActiveTool('select')
    setSelectedIds(elements.map((el) => el.id))
  }, [elements])

  const handleClearSelection = useCallback(() => {
    setSelectedIds([])
  }, [])

  const showProperties = hasSelection || PROPERTY_TOOLS.has(activeTool)

  const handleResetView = useCallback(() => {
    setPan({ x: 0, y: 0 })
    setZoom(1)
  }, [])

  const handleZoomBy = useCallback(
    (delta) => {
      const nextZoom = Math.min(4, Math.max(0.25, Number((zoom + delta).toFixed(2))))
      if (nextZoom === zoom) return

      const leftOffset =
        window.innerWidth >= 640 && showProperties ? 238 : 0
      const topOffset = 74
      const cx = leftOffset + (window.innerWidth - leftOffset) / 2
      const cy = topOffset + (window.innerHeight - topOffset) / 2

      const wx = (cx - pan.x) / zoom
      const wy = (cy - pan.y) / zoom

      setZoom(nextZoom)
      setPan({
        x: cx - wx * nextZoom,
        y: cy - wy * nextZoom,
      })
    },
    [pan.x, pan.y, showProperties, zoom],
  )

  const handleSelectTool = useCallback((toolId) => {
    setActiveTool(toolId)
    if (toolId !== 'select') {
      setSelectedIds([])
    }
  }, [])

  const handleInsertImage = useCallback(() => {
    imageInputRef.current?.click()
  }, [])

  const insertVisualElement = useCallback(
    (src, width, height, extra = {}) => {
      const leftOffset = window.innerWidth >= 640 && showProperties ? 238 : 0
      const topOffset = 74
      const cx =
        (leftOffset + (window.innerWidth - leftOffset) / 2 - pan.x) / zoom
      const cy =
        (topOffset + (window.innerHeight - topOffset) / 2 - pan.y) / zoom

      const imageEl = {
        id: crypto.randomUUID(),
        type: 'image',
        x: cx - width / 2,
        y: cy - height / 2,
        width,
        height,
        angle: 0,
        src,
        opacity: 100,
        seed: Math.floor(Math.random() * 100000),
        ...extra,
      }

      commitElements([...elements, imageEl])
      setActiveTool('select')
      setSelectedIds([imageEl.id])
    },
    [commitElements, elements, pan.x, pan.y, showProperties, zoom],
  )

  const handleImageFileChange = useCallback(
    (event) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return

      const reader = new FileReader()
      reader.onload = () => {
        const src = typeof reader.result === 'string' ? reader.result : null
        if (!src) return

        const img = new Image()
        img.onload = () => {
          const maxDim = 360
          const natW = img.naturalWidth || 280
          const natH = img.naturalHeight || 200
          const scale = Math.min(1, maxDim / Math.max(natW, natH))
          const width = Math.max(40, Math.round(natW * scale))
          const height = Math.max(40, Math.round(natH * scale))
          insertVisualElement(src, width, height)
        }
        img.src = src
      }
      reader.readAsDataURL(file)
    },
    [insertVisualElement],
  )

  const handleOpenIconPicker = useCallback(() => {
    setShapePickerOpen(false)
    setIconPickerOpen((prev) => !prev)
  }, [])

  const handleOpenShapePicker = useCallback(() => {
    setIconPickerOpen(false)
    setShapePickerOpen((prev) => !prev)
  }, [])

  const handleSelectIcon = useCallback(
    ({ src, width, height, iconBody, iconViewBox }) => {
      insertVisualElement(src, width, height, {
        isIcon: true,
        iconBody,
        iconViewBox,
        strokeColor: activeStyleProps.strokeColor,
        backgroundColor: 'transparent',
      })
    },
    [activeStyleProps.strokeColor, insertVisualElement],
  )

  const handleToggleToolLock = useCallback(() => {
    setToolLocked((prev) => !prev)
  }, [])

  useKeyboardShortcuts({
    hasSelection,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onSelectAll: handleSelectAll,
    onClearSelection: handleClearSelection,
    onDuplicateSelected: handleDuplicateSelected,
    onDeleteSelected: handleDeleteSelected,
    onSelectTool: handleSelectTool,
    onInsertImage: handleInsertImage,
    onOpenIconPicker: handleOpenIconPicker,
    onOpenShapePicker: handleOpenShapePicker,
    onToggleToolLock: handleToggleToolLock,
    onZoomBy: handleZoomBy,
    onResetView: handleResetView,
  })

  return (
    <div className="fixed inset-0 overflow-hidden bg-white select-none">
      <TopMenu
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((prev) => !prev)}
        onExportPng={() => canvasApiRef.current?.exportPng()}
        onResetView={handleResetView}
        onClearCanvas={handleClearCanvas}
      />

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileChange}
        className="hidden"
      />

      <TopToolbar
        activeTool={activeTool}
        hasSelection={hasSelection}
        toolLocked={toolLocked}
        onSelectTool={handleSelectTool}
        onToggleToolLock={handleToggleToolLock}
        onInsertImage={handleInsertImage}
        onOpenIconPicker={handleOpenIconPicker}
        onOpenShapePicker={handleOpenShapePicker}
        onDuplicateSelected={handleDuplicateSelected}
        onDeleteSelected={handleDeleteSelected}
        onClearCanvas={handleClearCanvas}
      />

      <IconPicker
        isOpen={iconPickerOpen}
        strokeColor={activeStyleProps.strokeColor}
        onClose={() => setIconPickerOpen(false)}
        onSelectIcon={handleSelectIcon}
      />

      <ShapePicker
        isOpen={shapePickerOpen}
        activeTool={activeTool}
        onClose={() => setShapePickerOpen(false)}
        onSelectShape={handleSelectTool}
      />

      {showProperties && (
        <PropertiesPanel
          styleProps={activeStyleProps}
          hasSelection={hasSelection}
          isTextMode={isTextMode}
          isArrowMode={isArrowMode}
          isLineMode={isLineMode}
          isDrawMode={isDrawMode}
          isIconMode={isIconMode}
          onUpdateStyle={handleUpdateStyle}
          onLayerAction={handleLayerAction}
        />
      )}

      <WhiteboardCanvas
        ref={canvasApiRef}
        elements={elements}
        selectedIds={selectedIds}
        activeTool={activeTool}
        styleProps={activeStyleProps}
        showGrid={showGrid}
        pan={pan}
        zoom={zoom}
        onSelectElements={setSelectedIds}
        onChangeElements={setElements}
        onCommitElements={commitElements}
        onPanChange={setPan}
        onZoomChange={setZoom}
        onDuplicateSelected={handleDuplicateSelected}
        onDeleteSelected={handleDeleteSelected}
        onAutoSwitchToSelect={(newId) => {
          if (toolLocked) return
          setActiveTool('select')
          setSelectedIds(newId ? [newId] : [])
        }}
      />

      <BottomControls
        canUndo={canUndo}
        canRedo={canRedo}
        zoom={zoom}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onZoomBy={handleZoomBy}
        onResetView={handleResetView}
      />

      <MobileControls
        activeTool={activeTool}
        hasSelection={hasSelection}
        showProperties={showProperties}
        isTextMode={isTextMode}
        isArrowMode={isArrowMode}
        isLineMode={isLineMode}
        isDrawMode={isDrawMode}
        isIconMode={isIconMode}
        toolLocked={toolLocked}
        styleProps={activeStyleProps}
        canUndo={canUndo}
        canRedo={canRedo}
        onSelectTool={handleSelectTool}
        onToggleToolLock={handleToggleToolLock}
        onInsertImage={handleInsertImage}
        onOpenIconPicker={handleOpenIconPicker}
        onOpenShapePicker={handleOpenShapePicker}
        onUpdateStyle={handleUpdateStyle}
        onLayerAction={handleLayerAction}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onDuplicateSelected={handleDuplicateSelected}
        onDeleteSelected={handleDeleteSelected}
        onClearCanvas={handleClearCanvas}
      />
    </div>
  )
}

export default App
