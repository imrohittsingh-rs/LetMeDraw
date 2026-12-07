// Freehand drawing tool variants
export const DRAW_TOOLS = [
  { id: 'highlighter', label: 'Highlighter' },
  { id: 'marker', label: 'Marker' },
  { id: 'pen', label: 'Pen' },
]

// Set of active freehand drawing tool IDs
export const DRAW_TOOL_IDS = new Set(DRAW_TOOLS.map((t) => t.id))

// Initial stroke color, weight, and opacity per draw tool
export const DEFAULT_DRAW_STYLES = {
  pen: { strokeColor: '#1e1e1e', strokeWidth: 3, opacity: 100 },
  marker: { strokeColor: '#1e1e1e', strokeWidth: 9, opacity: 100 },
  highlighter: { strokeColor: '#fde047', strokeWidth: 22, opacity: 45 },
}

// Primary tools displayed in the desktop top toolbar
export const TOP_TOOLS = [
  { id: 'hand', label: 'Hand (Pan)', shortcut: 'H', showShortcut: false },
  { id: 'select', label: 'Selection', shortcut: 'V', showShortcut: true },
  { id: 'rectangle', label: 'Rectangle', shortcut: 'R', showShortcut: true },
  { id: 'diamond', label: 'Diamond', shortcut: 'D', showShortcut: true },
  { id: 'triangle', label: 'Triangle', shortcut: 'G', showShortcut: true },
  { id: 'circle', label: 'Ellipse', shortcut: 'O', showShortcut: true },
  { id: 'arrow', label: 'Arrow', shortcut: 'A', showShortcut: true },
  { id: 'line', label: 'Line', shortcut: 'L', showShortcut: true },
  { id: 'pen', label: 'Draw', shortcut: 'P', showShortcut: true },
  { id: 'text', label: 'Text', shortcut: 'T', showShortcut: true },
  { id: 'note', label: 'Sticky Note', shortcut: 'N', showShortcut: true },
  { id: 'eraser', label: 'Eraser', shortcut: 'E', showShortcut: true },
]

export const STROKE_COLORS = [
  { name: 'Charcoal Black', hex: '#1e1e1e' },
  { name: 'Crimson Red', hex: '#e03131' },
  { name: 'Forest Green', hex: '#2f9e44' },
  { name: 'Cobalt Blue', hex: '#1971c2' },
  { name: 'Warm Orange', hex: '#f08c00' },
]

export const BACKGROUND_COLORS = [
  { name: 'Transparent', hex: 'transparent' },
  { name: 'Blush Pink', hex: '#ffc9c9' },
  { name: 'Mint Green', hex: '#b2f2bb' },
  { name: 'Sky Blue', hex: '#a5d8ff' },
  { name: 'Pale Yellow', hex: '#ffec99' },
]

export const FILL_STYLES = [
  { id: 'hachure', label: 'Hachure' },
  { id: 'cross-hatch', label: 'Cross-hatch' },
  { id: 'solid', label: 'Solid' },
]

export const ARROW_TYPES = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'curved', label: 'Curved' },
  { id: 'elbow', label: 'Elbow' },
]

export const STROKE_WIDTHS = [
  { id: 'thin', label: 'Thin', value: 1.5 },
  { id: 'medium', label: 'Medium', value: 3 },
  { id: 'bold', label: 'Bold', value: 5 },
]

export const STROKE_STYLES = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
]

export const SLOPPINESS_LEVELS = [
  { id: 0, label: 'Architect' },
  { id: 1, label: 'Artist' },
  { id: 2, label: 'Cartoonist' },
]

export const EDGE_STYLES = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'round', label: 'Round' },
]

export const FONT_FAMILIES = [
  {
    id: 'hand',
    label: 'Hand-drawn',
    css: '"Shadows Into Light", "Caveat", "Segoe Print", "Bradley Hand", cursive',
  },
  {
    id: 'sans',
    label: 'Normal',
    css: '"Assistant", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: 'mono',
    label: 'Code',
    css: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
  },
  {
    id: 'serif',
    label: 'Serif',
    css: 'Georgia, "Times New Roman", serif',
  },
]

export const FONT_SIZES = [
  { id: 's', label: 'S', value: 16 },
  { id: 'm', label: 'M', value: 20 },
  { id: 'l', label: 'L', value: 28 },
  { id: 'xl', label: 'XL', value: 36 },
]

export const TEXT_ALIGNMENTS = [
  { id: 'left', label: 'Left' },
  { id: 'center', label: 'Center' },
  { id: 'right', label: 'Right' },
]

// Default style properties applied to new elements
export const DEFAULT_STYLE = {
  strokeColor: '#1e1e1e',
  backgroundColor: '#ffc9c9',
  textBackgroundColor: 'transparent',
  fillStyle: 'hachure',
  arrowType: 'sharp',
  strokeWidth: 3,
  strokeStyle: 'solid',
  sloppiness: 0,
  edges: 'sharp',
  opacity: 100,
  fontFamily: 'hand',
  fontSize: 20,
  fontWeight: 'normal',
  fontStyle: 'normal',
  textAlign: 'left',
}

export const MAX_HISTORY_STEPS = 50
export const MIN_NOTE_WIDTH = 140
export const MIN_NOTE_HEIGHT = 120
