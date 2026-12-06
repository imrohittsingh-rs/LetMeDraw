![LetMeDraw](public/banner.svg)

[![React](https://img.shields.io/badge/REACT-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/VITE-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TAILWIND-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![HTML5 Canvas](https://img.shields.io/badge/HTML5_CANVAS-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
[![JavaScript](https://img.shields.io/badge/JAVASCRIPT-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![React Icons](https://img.shields.io/badge/REACT_ICONS-E91E63?style=for-the-badge&logo=react&logoColor=white)](https://react-icons.github.io/react-icons/)
[![ESLint](https://img.shields.io/badge/ESLINT-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)](https://eslint.org/)

## About

[LetMeDraw](https://github.com/imrohittsingh-rs/LetMeDraw) is a lightweight, minimalist 2D whiteboard for sketching, diagramming, and organizing sticky notes. Built with React and the HTML5 2D Canvas API, it delivers deterministic hand-drawn strokes, flexible shape styling, smooth infinite pan and zoom, and instant PNG export in a clean, distraction-free interface.

## Live Demo

[Try LetMeDraw](https://let-me-draw.vercel.app/)

## Preview

![LetMeDraw Preview](public/preview.png)

## Features

- **Drawing tools:** Pen, rectangle, diamond, ellipse, arrow, line, text, sticky note, eraser, selection, and hand (pan)
- **Custom styling:** Stroke/background colors, hachure/cross-hatch/solid fills, stroke width & style, sloppiness levels (`Architect`, `Artist`, `Cartoonist`), sharp/round edges, opacity, and layer ordering
- **Canvas navigation:** Smooth pan and zoom (`Space + Drag`, `Ctrl/Cmd + Wheel`, or bottom-left zoom controls) plus an optional dot grid
- **Editing & export:** Move/resize elements, double-click inline text and sticky-note editing, 50-step undo/redo history, and PNG export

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
| `H` `V` `R` `D` `O` `A` `L` `P` `T` `N` `E` | Switch tools (Hand, Select, Rectangle, Diamond, Ellipse, Arrow, Line, Pen, Text, Note, Eraser) |
| `Space` + Drag | Temporary pan |
| `Shift` + Drag | Constrain aspect ratio or 45° angle |
| `Double-Click` | Edit existing text or sticky note |
| `Ctrl/Cmd + Z` / `Y` | Undo / Redo |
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
│   └── cursors/
│       └── pen.svg                   # Custom pen cursor icon
└── src/
    ├── main.jsx                      # React root mount + global CSS import
    ├── global.css                    # Tailwind import, viewport lock, slider, cursor & grid styles
    ├── App.jsx                       # Top-level state, history, style updates, layout
    ├── constants/
    │   └── canvasDefaults.js         # Tool definitions, swatches, style defaults, limits
    ├── hooks/
    │   ├── useCanvasInteractions.js  # Pointer, drag, resize, erase, pan, wheel, draft logic
    │   └── useKeyboardShortcuts.js   # Global keyboard & canvas zoom shortcuts
    ├── utils/
    │   ├── geometry.js               # Bounding boxes and hit-testing (elements & handles)
    │   ├── sketchPrimitives.js       # Seeded RNG, fill patterns, sketchy lines, text wrap
    │   └── canvasRenderer.js         # Renders elements and selection boxes to 2D context
    └── components/
        ├── BottomControls.jsx        # Fixed bottom-left Undo/Redo/Zoom + mobile Style toggle
        ├── CanvasIcons.jsx           # React Icons imports and tool/property icon wrappers
        ├── ColorSwatchRow.jsx        # Reusable swatch + custom color input row
        ├── InlineEditors.jsx         # Floating text and sticky-note textarea overlays
        ├── PropertiesPanel.jsx       # Left floating inspector for shape & note styling
        ├── ToolTip.jsx               # Hover tooltip badge (top/bottom & left/center/right)
        ├── TopMenu.jsx               # Top-left hamburger menu (Export, Grid, Reset, Clear)
        ├── TopToolbar.jsx            # Top-center tool dock (tools and More menu)
        └── WhiteboardCanvas.jsx      # Canvas lifecycle, DPR render loop, PNG export
```
