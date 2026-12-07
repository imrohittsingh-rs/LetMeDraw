const STORAGE_KEY = 'letmedraw:canvas:v1'

const DEFAULT_SAVED_STATE = {
  elements: [],
  pan: { x: 0, y: 0 },
  zoom: 1,
  showGrid: false,
}

// Loads and validates saved elements, pan, zoom, and grid state from localStorage
export function loadCanvasState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SAVED_STATE
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SAVED_STATE

    const elements = Array.isArray(parsed.elements)
      ? parsed.elements.filter((el) => el && typeof el === 'object' && typeof el.type === 'string')
      : []

    const panX = parsed.pan?.x
    const panY = parsed.pan?.y
    const pan =
      Number.isFinite(panX) && Number.isFinite(panY)
        ? { x: panX, y: panY }
        : DEFAULT_SAVED_STATE.pan

    const zoom = Number.isFinite(parsed.zoom)
      ? Math.min(4, Math.max(0.25, parsed.zoom))
      : DEFAULT_SAVED_STATE.zoom

    const showGrid =
      typeof parsed.showGrid === 'boolean'
        ? parsed.showGrid
        : DEFAULT_SAVED_STATE.showGrid

    return { elements, pan, zoom, showGrid }
  } catch {
    return DEFAULT_SAVED_STATE
  }
}

// Persists the current canvas elements and viewport settings to localStorage
export function saveCanvasState(state) {
  try {
    const payload = {
      elements: state.elements,
      pan: state.pan,
      zoom: state.zoom,
      showGrid: state.showGrid,
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}
