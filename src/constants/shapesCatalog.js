// Generates normalized [0..1] polygon vertices for star and burst shapes
function makeStarVertices(points, innerRatio) {
  const raw = []
  for (let i = 0; i < points * 2; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / points
    const r = i % 2 === 0 ? 0.5 : 0.5 * innerRatio
    raw.push([0.5 + Math.cos(angle) * r, 0.5 + Math.sin(angle) * r])
  }
  const xs = raw.map(([x]) => x)
  const ys = raw.map(([, y]) => y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = maxX - minX || 1
  const spanY = maxY - minY || 1
  return raw.map(([x, y]) => [
    Number(((x - minX) / spanX).toFixed(4)),
    Number(((y - minY) / spanY).toFixed(4)),
  ])
}

export const SHAPES_CATALOG = [
  // Basic geometry
  {
    id: 'rectangle',
    label: 'Square',
    shortcut: 'R',
    kind: 'rect',
  },
  {
    id: 'rounded-rectangle',
    label: 'Rounded square',
    kind: 'rounded-rect',
  },
  {
    id: 'circle',
    label: 'Circle',
    shortcut: 'O',
    kind: 'ellipse',
  },
  {
    id: 'triangle',
    label: 'Triangle',
    shortcut: 'G',
    kind: 'polygon',
    vertices: [
      [0.5, 0],
      [1, 1],
      [0, 1],
    ],
  },
  {
    id: 'triangle-down',
    label: 'Inverted triangle',
    kind: 'polygon',
    vertices: [
      [0, 0],
      [1, 0],
      [0.5, 1],
    ],
  },
  {
    id: 'diamond',
    label: 'Diamond',
    shortcut: 'D',
    kind: 'polygon',
    vertices: [
      [0.5, 0],
      [1, 0.5],
      [0.5, 1],
      [0, 0.5],
    ],
  },
  {
    id: 'pentagon',
    label: 'Pentagon',
    kind: 'polygon',
    vertices: [
      [0.5, 0],
      [1, 0.38],
      [0.81, 1],
      [0.19, 1],
      [0, 0.38],
    ],
  },
  {
    id: 'hexagon',
    label: 'Hexagon',
    kind: 'polygon',
    vertices: [
      [0.5, 0],
      [1, 0.25],
      [1, 0.75],
      [0.5, 1],
      [0, 0.75],
      [0, 0.25],
    ],
  },
  {
    id: 'hexagon-flat',
    label: 'Flat hexagon',
    kind: 'polygon',
    vertices: [
      [0.25, 0],
      [0.75, 0],
      [1, 0.5],
      [0.75, 1],
      [0.25, 1],
      [0, 0.5],
    ],
  },
  {
    id: 'octagon',
    label: 'Octagon',
    kind: 'polygon',
    vertices: [
      [0.29, 0],
      [0.71, 0],
      [1, 0.29],
      [1, 0.71],
      [0.71, 1],
      [0.29, 1],
      [0, 0.71],
      [0, 0.29],
    ],
  },
  {
    id: 'chamfer-square',
    label: 'Beveled square',
    kind: 'polygon',
    vertices: [
      [0.18, 0],
      [0.82, 0],
      [1, 0.18],
      [1, 0.82],
      [0.82, 1],
      [0.18, 1],
      [0, 0.82],
      [0, 0.18],
    ],
  },
  // Stars & seals
  {
    id: 'star-4',
    label: '4-point star',
    kind: 'polygon',
    vertices: makeStarVertices(4, 0.36),
  },
  {
    id: 'star',
    label: '5-point star',
    kind: 'polygon',
    vertices: makeStarVertices(5, 0.42),
  },
  {
    id: 'star-6',
    label: '6-point star',
    kind: 'polygon',
    vertices: makeStarVertices(6, 0.56),
  },
  {
    id: 'star-8',
    label: '8-point star',
    kind: 'polygon',
    vertices: makeStarVertices(8, 0.65),
  },
  {
    id: 'star-10',
    label: '10-point burst',
    kind: 'polygon',
    vertices: makeStarVertices(10, 0.78),
  },
  {
    id: 'star-12',
    label: '12-point burst',
    kind: 'polygon',
    vertices: makeStarVertices(12, 0.74),
  },
  {
    id: 'star-16',
    label: '16-point burst',
    kind: 'polygon',
    vertices: makeStarVertices(16, 0.82),
  },
  {
    id: 'seal-24',
    label: '24-point seal',
    kind: 'polygon',
    vertices: makeStarVertices(24, 0.89),
  },
  {
    id: 'seal-32',
    label: '32-point seal',
    kind: 'polygon',
    vertices: makeStarVertices(32, 0.91),
  },
  // Block arrows
  {
    id: 'arrow-right',
    label: 'Arrow right',
    kind: 'polygon',
    vertices: [
      [0, 0.28],
      [0.56, 0.28],
      [0.56, 0],
      [1, 0.5],
      [0.56, 1],
      [0.56, 0.72],
      [0, 0.72],
    ],
  },
  {
    id: 'arrow-left',
    label: 'Arrow left',
    kind: 'polygon',
    vertices: [
      [1, 0.28],
      [0.44, 0.28],
      [0.44, 0],
      [0, 0.5],
      [0.44, 1],
      [0.44, 0.72],
      [1, 0.72],
    ],
  },
  {
    id: 'arrow-up',
    label: 'Arrow up',
    kind: 'polygon',
    vertices: [
      [0.28, 1],
      [0.28, 0.44],
      [0, 0.44],
      [0.5, 0],
      [1, 0.44],
      [0.72, 0.44],
      [0.72, 1],
    ],
  },
  {
    id: 'arrow-down',
    label: 'Arrow down',
    kind: 'polygon',
    vertices: [
      [0.28, 0],
      [0.28, 0.56],
      [0, 0.56],
      [0.5, 1],
      [1, 0.56],
      [0.72, 0.56],
      [0.72, 0],
    ],
  },
  {
    id: 'arrow-horizontal',
    label: 'Double arrow horizontal',
    kind: 'polygon',
    vertices: [
      [0, 0.5],
      [0.28, 0.16],
      [0.28, 0.36],
      [0.72, 0.36],
      [0.72, 0.16],
      [1, 0.5],
      [0.72, 0.84],
      [0.72, 0.64],
      [0.28, 0.64],
      [0.28, 0.84],
    ],
  },
  {
    id: 'arrow-vertical',
    label: 'Double arrow vertical',
    kind: 'polygon',
    vertices: [
      [0.5, 0],
      [0.84, 0.28],
      [0.64, 0.28],
      [0.64, 0.72],
      [0.84, 0.72],
      [0.5, 1],
      [0.16, 0.72],
      [0.36, 0.72],
      [0.36, 0.28],
      [0.16, 0.28],
    ],
  },
  // Ribbons, tags & callouts
  {
    id: 'pentagon-arrow',
    label: 'Pentagon arrow',
    kind: 'polygon',
    vertices: [
      [0, 0.16],
      [0.72, 0.16],
      [1, 0.5],
      [0.72, 0.84],
      [0, 0.84],
    ],
  },
  {
    id: 'chevron',
    label: 'Chevron',
    kind: 'polygon',
    vertices: [
      [0, 0.16],
      [0.72, 0.16],
      [1, 0.5],
      [0.72, 0.84],
      [0, 0.84],
      [0.24, 0.5],
    ],
  },
  {
    id: 'ribbon',
    label: 'Ribbon banner',
    kind: 'polygon',
    vertices: [
      [0, 0.16],
      [1, 0.16],
      [0.82, 0.5],
      [1, 0.84],
      [0, 0.84],
      [0.18, 0.5],
    ],
  },
  {
    id: 'wide-hexagon',
    label: 'Wide hexagon',
    kind: 'polygon',
    vertices: [
      [0.18, 0.16],
      [0.82, 0.16],
      [1, 0.5],
      [0.82, 0.84],
      [0.18, 0.84],
      [0, 0.5],
    ],
  },
  {
    id: 'pill',
    label: 'Pill',
    kind: 'pill',
  },
  {
    id: 'speech-bubble',
    label: 'Speech bubble',
    kind: 'polygon',
    vertices: [
      [0, 0],
      [1, 0],
      [1, 0.76],
      [0.42, 0.76],
      [0.18, 1],
      [0.22, 0.76],
      [0, 0.76],
    ],
  },
  {
    id: 'speech-oval',
    label: 'Oval speech bubble',
    kind: 'speech-oval',
  },
  // Symbols
  {
    id: 'heart',
    label: 'Heart',
    kind: 'heart',
  },
  {
    id: 'cross',
    label: 'Cross',
    kind: 'polygon',
    vertices: [
      [0.34, 0],
      [0.66, 0],
      [0.66, 0.34],
      [1, 0.34],
      [1, 0.66],
      [0.66, 0.66],
      [0.66, 1],
      [0.34, 1],
      [0.34, 0.66],
      [0, 0.66],
      [0, 0.34],
      [0.34, 0.34],
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud',
    kind: 'cloud',
  },
  // Shields, banners & quadrilaterals
  {
    id: 'shield-banner',
    label: 'Pointed banner',
    kind: 'polygon',
    vertices: [
      [0.1, 0],
      [0.9, 0],
      [0.9, 0.82],
      [0.5, 1],
      [0.1, 0.82],
    ],
  },
  {
    id: 'bookmark',
    label: 'Bookmark',
    kind: 'polygon',
    vertices: [
      [0.1, 0],
      [0.9, 0],
      [0.9, 1],
      [0.5, 0.8],
      [0.1, 1],
    ],
  },
  {
    id: 'double-banner',
    label: 'Peaked banner',
    kind: 'polygon',
    vertices: [
      [0, 0.16],
      [0.5, 0],
      [1, 0.16],
      [1, 0.84],
      [0.5, 1],
      [0, 0.84],
    ],
  },
  {
    id: 'cut-square',
    label: 'Snipped square',
    kind: 'polygon',
    vertices: [
      [0.1, 0],
      [0.9, 0],
      [1, 0.1],
      [1, 0.9],
      [0.9, 1],
      [0.1, 1],
      [0, 0.9],
      [0, 0.1],
    ],
  },
  {
    id: 'parallelogram',
    label: 'Parallelogram right',
    kind: 'polygon',
    vertices: [
      [0.22, 0.14],
      [1, 0.14],
      [0.78, 0.86],
      [0, 0.86],
    ],
  },
  {
    id: 'parallelogram-left',
    label: 'Parallelogram left',
    kind: 'polygon',
    vertices: [
      [0, 0.14],
      [0.78, 0.14],
      [1, 0.86],
      [0.22, 0.86],
    ],
  },
  {
    id: 'trapezoid',
    label: 'Trapezoid',
    kind: 'polygon',
    vertices: [
      [0.2, 0.14],
      [0.8, 0.14],
      [1, 0.86],
      [0, 0.86],
    ],
  },
  {
    id: 'trapezoid-down',
    label: 'Inverted trapezoid',
    kind: 'polygon',
    vertices: [
      [0, 0.14],
      [1, 0.14],
      [0.8, 0.86],
      [0.2, 0.86],
    ],
  },
  {
    id: 'arch-down',
    label: 'Bottom arch',
    kind: 'arch-down',
  },
  {
    id: 'arch-up',
    label: 'Top arch',
    kind: 'arch-up',
  },
  {
    id: 'right-triangle',
    label: 'Right triangle',
    kind: 'polygon',
    vertices: [
      [0, 0],
      [1, 1],
      [0, 1],
    ],
  },
  {
    id: 'lightning',
    label: 'Lightning',
    kind: 'polygon',
    vertices: [
      [0.56, 0],
      [0.06, 0.56],
      [0.45, 0.56],
      [0.35, 1],
      [0.94, 0.42],
      [0.53, 0.42],
    ],
  },
]

// Lookup map of shape definitions keyed by shape ID
export const SHAPES_BY_ID = Object.fromEntries(
  SHAPES_CATALOG.map((shape) => [shape.id, shape]),
)

// Set of all valid shape type IDs
export const SHAPE_IDS = new Set(SHAPES_CATALOG.map((shape) => shape.id))

// Returns true when the given tool/element type is a catalog shape
export function isShapeType(type) {
  return SHAPE_IDS.has(type)
}
