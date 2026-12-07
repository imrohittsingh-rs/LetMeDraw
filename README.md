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

- **Tools:** Draw (`Highlighter`, `Marker`, `Pen` with live nib weight bubble), shape catalog (rectangles, polygons, stars, block arrows, callouts & arches), arrow (`Sharp`, `Curved`, `Elbow`), line, text, sticky note, image insert, searchable Iconify icon picker, laser pointer, eraser, marquee & multi-selection, hand (pan), and tool lock
- **Styling & icons:** Stroke and background colors (with custom color picker), fills (`Hachure`, `Cross-hatch`, `Solid`), weight & opacity sliders with live previews, stroke width/style, sloppiness, sharp/round edges, layer order, and icon stroke/background recoloring
- **Text:** Double-click (on selection, shapes, or empty canvas) to create or edit, font family, size (`S`–`XL`), bold, italic, alignment, and text background color
- **Transforms:** Single and multi-object marquee selection, move, resize from corners or edges (with proportional aspect-ratio locking on icons), drag curved/elbow arrow handles, and rigid group rotation
- **Navigation & export:** Pan and zoom, optional dot grid, localStorage persistence, 50-step undo/redo, responsive mobile bottom toolbar, and PNG export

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
| `S` | Open all-shapes picker |
| `Shift + I` | Insert image |
| `Space` + Drag | Temporary pan |
| `Shift` + Drag | Constrain aspect ratio, 45° line angle, or 15° rotation snap |
| `Shift + Click` / Drag | Toggle elements in multi-selection or box-select |
| `Double-Click` | Create text at cursor or edit existing text / sticky note (selection & shape modes) |
| `Ctrl/Cmd + A` | Select all elements |
| `Escape` | Clear current selection |
| `Ctrl/Cmd + Z` / `Y` / `Shift + Z` | Undo / Redo |
| `Ctrl/Cmd + D` | Duplicate selected element(s) |
| `Delete` / `Backspace` | Delete selected element(s) |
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
│   └── preview.png                   # README preview screenshot
└── src/
    ├── main.jsx                      # React root mount + global CSS import
    ├── global.css                    # Tailwind import, viewport lock, range slider & laser styles
    ├── App.jsx                       # Top-level state, multi-selection, history, style updates & layout
    ├── constants/
    │   ├── canvasDefaults.js         # Tool/draw variants, swatches, font/style defaults, limits
    │   └── shapesCatalog.js          # Shape definitions, polygon vertices & catalog lookup helpers
    ├── hooks/
    │   ├── useCanvasInteractions.js  # Pointer orchestration, marquee/group transforms, laser & cursor tips
    │   ├── useInlineDrafts.js        # Floating text & sticky-note draft state and commit logic
    │   ├── useKeyboardShortcuts.js   # Global keyboard, tool, selection, image/icon & zoom shortcuts
    │   ├── useOutsideClick.js        # Shared pointerdown outside-click hook for menus/popovers
    │   └── useViewportNavigation.js  # Spacebar pan, wheel zoom/pan & screen-to-world coordinates
    ├── utils/
    │   ├── canvasRenderer.js         # Renders elements, marquee box, single & group selection boxes
    │   ├── canvasStorage.js          # localStorage persistence for canvas elements, pan, zoom & grid
    │   ├── elementTransforms.js      # Pure create, move, single/group resize & rotate, arrow & draw transforms
    │   ├── geometry.js               # Bounding boxes, marquee intersection, rotation math & hit-testing
    │   ├── iconSvg.js                # Builds recolorable Iconify SVG data URLs for canvas rendering
    │   ├── sketchPrimitives.js       # Seeded RNG, fill patterns, sketchy lines, polygons & text wrap
    │   └── textUtils.js              # Font CSS/canvas builders and measured text box sizing
    └── components/
        ├── BottomControls.jsx        # Desktop bottom-left Undo/Redo/Zoom controls
        ├── CanvasIcons.jsx           # React Icons imports and tool/property icon wrappers
        ├── ColorPickerRow.jsx        # Reusable color swatch + custom color picker row
        ├── IconPicker.jsx            # Searchable Iconify icon picker popover
        ├── InlineEditors.jsx         # Floating text and sticky-note textarea overlays
        ├── MobileControls.jsx        # Mobile bottom dock, sub-toolbars & anchored style popovers
        ├── PropertiesPanel.jsx       # Desktop left inspector for shape, draw, text, note & icon properties
        ├── ShapeActionsOverlay.jsx   # Floating duplicate/delete toolbar anchored to selection bounds
        ├── ShapePicker.jsx           # Extended shape catalog popover and SVG glyphs
        ├── StyleOptions.jsx          # Shared style controls, weight/opacity sliders with previews & layers
        ├── ToolTip.jsx               # Hover tooltip badge (desktop)
        ├── TopMenu.jsx               # Top-left hamburger menu (Export, Grid, Reset, Clear)
        ├── TopToolbar.jsx            # Desktop top-center tool dock, draw menu, tool lock & More options
        └── WhiteboardCanvas.jsx      # Canvas lifecycle, DPR render loop, React icon cursors & PNG export
```
