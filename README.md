![LetMeDraw](public/banner.svg)

[![React](https://img.shields.io/badge/REACT-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/VITE-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TAILWIND-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![HTML5 Canvas](https://img.shields.io/badge/HTML5_CANVAS-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
[![React Icons](https://img.shields.io/badge/REACT_ICONS-E91E63?style=for-the-badge&logo=react&logoColor=white)](https://react-icons.github.io/react-icons/)
[![Iconify](https://img.shields.io/badge/ICONIFY-1769AA?style=for-the-badge&logo=iconify&logoColor=white)](https://iconify.design/)
[![ESLint](https://img.shields.io/badge/ESLINT-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)](https://eslint.org/)

## About

[LetMeDraw](https://github.com/imrohittsingh-rs/LetMeDraw) is a lightweight, minimalist 2D whiteboard for sketching, diagramming, and organizing sticky notes. Built with React and the HTML5 2D Canvas API, it delivers deterministic hand-drawn strokes, flexible shape styling, smooth infinite pan and zoom, and instant PNG export in a clean, distraction-free interface.

## Live Demo

[Try LetMeDraw](https://let-me-draw.vercel.app/)

## Preview

![LetMeDraw Preview](public/preview.png)

## Features

- **Tools:** Pen, rectangle, diamond, triangle, ellipse, arrow (`Sharp`, `Curved`, `Elbow`), line, text, sticky note, image insert, searchable Iconify icon picker, laser pointer, eraser, selection, hand (pan), and tool lock
- **Styling & icons:** Stroke and background colors (with custom color picker), fills (`Hachure`, `Cross-hatch`, `Solid`), stroke width/style, sloppiness, sharp/round edges, opacity, layer order, and icon stroke/background recoloring
- **Text:** Double-click to create or edit, font family, size (`S`–`XL`), bold, italic, alignment, and text background color
- **Transforms:** Move, resize from corners or edges (with proportional aspect-ratio locking on icons), drag curved/elbow arrow handles, and rotate elements
- **Navigation & export:** Pan and zoom, optional dot grid, 50-step undo/redo, responsive mobile bottom toolbar, and PNG export

## Getting Started

```bash
git clone https://github.com/imrohittsingh-rs/LetMeDraw.git
cd LetMeDraw
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run lint` | Run ESLint across the project |
| `npm run preview` | Preview the production build locally |

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `H` `V` `R` `D` `G` `O` `A` `L` `P` `T` `N` `E` `U` | Switch tools (Hand, Select, Rectangle, Diamond, Triangle, Ellipse, Arrow, Line, Pen, Text, Note, Eraser, Laser) |
| `Q` | Toggle tool lock (keep active tool selected after drawing) |
| `I` | Open Iconify icon picker |
| `Shift + I` | Insert image |
| `Space` + Drag | Temporary pan |
| `Shift` + Drag | Constrain aspect ratio, 45° line angle, or 15° rotation snap |
| `Double-Click` | Create text at cursor or edit existing text / sticky note |
| `Ctrl/Cmd + Z` / `Y` / `Shift + Z` | Undo / Redo |
| `Ctrl/Cmd + D` | Duplicate selected element |
| `Delete` / `Backspace` | Delete selected element |
| `Ctrl/Cmd + +` / `-` / `0` | Zoom in / Zoom out / Reset view |

## Project Structure

```text
letmedraw/
├── index.html                        # App HTML shell and favicon link
├── package.json                      # Dependencies, scripts, and rollup override
├── vite.config.js                    # Vite plugins (React + Tailwind CSS)
├── eslint.config.js                  # ESLint flat config
├── public/
│   ├── banner.svg                    # README header banner
│   ├── favicon.svg                   # App icon
│   ├── preview.png                   # README preview screenshot
│   └── cursors/
│       ├── laser.svg                 # Custom laser pointer cursor icon
│       └── pen.svg                   # Custom pen cursor icon
└── src/
    ├── main.jsx                      # React root mount + global CSS import
    ├── global.css                    # Tailwind import, viewport lock, slider, cursor, laser & grid styles
    ├── App.jsx                       # Top-level state, history, style updates, tool lock, image/icon insert, layout
    ├── constants/
    │   └── canvasDefaults.js         # Tool definitions, swatches, font/style defaults, limits
    ├── hooks/
    │   ├── useCanvasInteractions.js  # Pointer orchestration, laser trail, hover resize cursors
    │   ├── useInlineDrafts.js        # Floating text & sticky-note draft state and commit logic
    │   ├── useKeyboardShortcuts.js   # Global keyboard, tool, tool-lock, image/icon & zoom shortcuts
    │   ├── useOutsideClick.js        # Shared pointerdown outside-click hook for menus/popovers
    │   └── useViewportNavigation.js  # Spacebar pan, wheel zoom/pan & screen-to-world coordinates
    ├── utils/
    │   ├── canvasRenderer.js         # Renders shapes, text, images, icon backgrounds, notes & selection box
    │   ├── elementTransforms.js      # Pure create, move, resize (proportional icons/text), arrow & rotate transforms
    │   ├── geometry.js               # Bounding boxes, rotation math & hit-testing (elements/handles)
    │   ├── iconSvg.js                # Builds recolorable Iconify SVG data URLs for canvas rendering
    │   ├── sketchPrimitives.js       # Seeded RNG, fill patterns, sketchy lines, polygons & text wrap
    │   └── textUtils.js              # Font CSS/canvas builders and measured text box sizing
    └── components/
        ├── BottomControls.jsx        # Desktop bottom-left Undo/Redo/Zoom controls
        ├── CanvasIcons.jsx           # React Icons imports and tool/property icon wrappers
        ├── ColorPickerRow.jsx        # Reusable color swatch + custom color picker row
        ├── IconPicker.jsx            # Searchable Iconify icon picker popover
        ├── InlineEditors.jsx         # Floating text and sticky-note textarea overlays
        ├── MobileControls.jsx        # Mobile bottom dock, shape sub-bar & anchored style popovers
        ├── PropertiesPanel.jsx       # Desktop left inspector for shape, text, note & icon properties
        ├── StyleOptions.jsx          # Shared shape, text & icon style controls, opacity & layers
        ├── ToolTip.jsx               # Hover tooltip badge (desktop)
        ├── TopMenu.jsx               # Top-left hamburger menu (Export, Grid, Reset, Clear)
        ├── TopToolbar.jsx            # Desktop top-center tool dock, tool lock & More options menu
        └── WhiteboardCanvas.jsx      # Canvas lifecycle, DPR render loop, laser SVG overlay & PNG export
```
