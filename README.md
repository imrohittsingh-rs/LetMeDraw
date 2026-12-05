# LetMeDraw

A lightweight 2D sketching, diagramming, and sticky-note canvas built with React, Vite, Tailwind CSS v4, React Icons, and the HTML5 2D Canvas API.

## Tech Stack

- **React 19** (`react`, `react-dom`)
- **Vite 7** (`vite`, `@vitejs/plugin-react`)
- **Tailwind CSS v4** (`tailwindcss`, `@tailwindcss/vite`)
- **React Icons** (`react-icons`, using `react-icons/lu` Lucide and `react-icons/tb` Tabler icon sets)
- **ESLint 9** (`eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server
npm run lint     # Run ESLint across the workspace
npm run build    # Build production bundle into dist/
npm run preview  # Preview the production build locally
```

> **Windows Rollup Override:** `package.json` includes `"overrides": { "rollup": "npm:@rollup/wasm-node@^4" }` so Vite uses Rollup's WASM build instead of native `.node` binaries that can be blocked by Windows Application Control policies.

---

## Project Structure

```text
letmedraw/
├── index.html                        # App HTML shell and favicon link
├── package.json                      # Dependencies, scripts, and rollup override
├── vite.config.js                    # Vite plugins (React + Tailwind CSS)
├── eslint.config.js                  # ESLint flat config
├── public/
│   └── favicon.svg                   # App icon
├── playground/                       # Original vanilla HTML/CSS/JS prototype (reference)
│   ├── index.html
│   ├── style.css
│   └── canvas.js
└── src/
    ├── main.jsx                      # React root mount + global CSS import
    ├── global.css                    # Tailwind import, viewport lock, slider & grid styles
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
        ├── TopToolbar.jsx            # Top-center tool dock (Lock, tools, More menu)
        └── WhiteboardCanvas.jsx      # Canvas lifecycle, DPR render loop, PNG export
```

---

## File-by-File Guide

### Root & Entry

- **`index.html`**: Defines the document head, links `/favicon.svg`, and mounts `#root` loading `src/main.jsx`.
- **`src/main.jsx`**: Mounts `<App />` inside React `StrictMode` and loads `src/global.css`.
- **`src/global.css`**: Imports Tailwind CSS (`@import "tailwindcss";`), locks `html`, `body`, and `#root` to `100%` width/height with `overflow: hidden` so browser zoom never creates stray scrollbars, and defines `.opacity-slider`, `.bg-checkerboard`, and `.canvas-grid-light`.
- **`src/App.jsx`**: Owns the core application state (`elements`, `history`, `historyIndex`, `selectedId`, `activeTool`, `isToolLocked`, `defaultStyle`, `showGrid`, `pan`, `zoom`, `mobilePanelOpen`) and coordinates updates between the toolbars, properties panel, and canvas. Keeping state at this level allows property edits, layer reordering, undo/redo, and shortcuts to operate on one consistent `elements` array.

### Constants

- **`src/constants/canvasDefaults.js`**: Stores `TOP_TOOLS` (tool IDs, labels, shortcut keys), `STROKE_COLORS`, `BACKGROUND_COLORS`, `FILL_STYLES`, `STROKE_WIDTHS`, `STROKE_STYLES`, `SLOPPINESS_LEVELS`, `EDGE_STYLES`, `DEFAULT_STYLE`, `MAX_HISTORY_STEPS` (`50`), and sticky-note minimum size constraints (`MIN_NOTE_WIDTH = 140`, `MIN_NOTE_HEIGHT = 120`). Keeping these values in one file avoids magic numbers scattered across UI and canvas code.

### Components

- **`src/components/CanvasIcons.jsx`**: Exports all UI icons from `react-icons/lu` and `react-icons/tb` alongside wrapper components (`ToolIcon`, `FillIcon`, `StrokeWidthIcon`, `StrokeStyleIcon`, `SloppinessIcon`, `EdgesIcon`) so every icon in the app comes from `react-icons`.
- **`src/components/ToolTip.jsx`**: Exports `TooltipBadge`, a CSS `group-hover` tooltip supporting `position` (`"bottom"` or `"top"`) and `align` (`"center"`, `"left"`, or `"right"`) so tooltips near screen edges or at the bottom-left bar stay inside the viewport.
- **`src/components/TopMenu.jsx`**: Renders the top-left menu button (`MenuIcon`) and its dropdown with **Export image (PNG)**, **Show grid**, **Reset canvas view**, and **Reset the canvas**.
- **`src/components/TopToolbar.jsx`**: Renders the floating top-center tool bar with the **Lock** toggle (`isToolLocked`), all 11 drawing/navigation tools with single-letter shortcut badges, and the **More** (`⋮`) menu (**Duplicate selected**, **Delete selected**, **Clear canvas**).
- **`src/components/PropertiesPanel.jsx`**: Renders the floating left inspector when a drawing tool or element is active/selected, exposing Stroke, Background, Fill, Stroke width, Stroke style, Sloppiness, Edges, Opacity (`0`–`100`), and Layers (`back`, `backward`, `forward`, `front`).
- **`src/components/ColorSwatchRow.jsx`**: Reusable swatch row + hidden native `<input type="color">` used by both **Stroke** and **Background** in `PropertiesPanel.jsx` to avoid duplicating swatch markup and selection logic.
- **`src/components/BottomControls.jsx`**: Renders the fixed bottom-left **Undo / Redo** group, **Zoom** (`-`, `%` reset, `+`) group, and the mobile-only **Style** toggle button at bottom-right.
- **`src/components/WhiteboardCanvas.jsx`**: Manages the HTML5 `<canvas>` element, device-pixel-ratio scaling, `ResizeObserver` redraws, PNG export via `useImperativeHandle`, and delegates interaction state to `useCanvasInteractions` while rendering `InlineEditors` above the canvas when typing.
- **`src/components/InlineEditors.jsx`**: Renders positioned `<textarea>` overlays for creating/editing `text` items and `note` (sticky note) items directly on top of the canvas.

### Hooks

- **`src/hooks/useCanvasInteractions.js`**: Encapsulates all direct canvas pointer & gesture logic:
  - Screen-to-world coordinate conversion (`(client - rect - pan) / zoom`)
  - Drawing shapes (`rectangle`, `diamond`, `circle`, `arrow`, `line`), freehand `pen` paths, and `note` sticky notes (including `Shift` square/45-degree constraints)
  - `select` tool hit-testing, moving, and 4-corner resizing (enforcing `MIN_NOTE_WIDTH` and `MIN_NOTE_HEIGHT` on sticky notes)
  - `eraser` click/drag element removal
  - `hand` tool, middle-mouse, and Spacebar panning
  - Native `window` `wheel` listener (`{ passive: false }`) so `Ctrl/Cmd + Wheel` / pinch zooms only the canvas without triggering browser page zoom on toolbars or the sidebar
  - Double-click inline editing for existing `note` and `text` elements
- **`src/hooks/useKeyboardShortcuts.js`**: Handles global `keydown` shortcuts: `Ctrl/Cmd + +/-/0` (canvas-only zoom centered in the workspace), `Ctrl/Cmd + Z` / `Ctrl/Cmd + Y` / `Ctrl/Cmd + Shift + Z` (history), `Ctrl/Cmd + D` (duplicate), `Delete` / `Backspace` (delete selected), and single-key tool selection (`H`, `V`, `R`, `D`, `O`, `A`, `L`, `P`, `T`, `N`, `E`).

### Canvas Utilities

- **`src/utils/geometry.js`**: Pure math helpers (`normalizeRect`, `getElementBounds`, `hitTestResizeHandle`, `hitTestElement`) shared between rendering and pointer hit-testing.
- **`src/utils/sketchPrimitives.js`**: Pure 2D Canvas drawing helpers (`createRng`, `getDashPattern`, `traceRoundedRect`, `traceDiamond`, `traceEllipse`, `drawFillPattern` for hachure/cross-hatch/solid, `drawSketchyLine`, and `wrapTextLines`).
- **`src/utils/canvasRenderer.js`**: Exports `renderElement` (all shape types, freehand strokes, text, sticky notes with flat offset shadow and date stamp, and images) and `renderSelectionBox` (selection outline and corner handles). Uses each element's `seed` with `createRng` so hand-drawn jitter stays deterministic across re-renders.

---

## Architecture & Data Flow

1. **Element Model**: Every drawn object on the board is a plain object in `App.jsx` (`elements` array) containing `id`, `type`, position/size (`x`, `y`, `width`, `height`, or `points` for `pen`), `seed`, and style properties (`strokeColor`, `backgroundColor`, `fillStyle`, `strokeWidth`, `strokeStyle`, `sloppiness`, `edges`, `opacity`, plus `text` / `dateLabel` for text and sticky notes).
2. **Draft vs. Committed History**: While dragging to draw, move, resize, or erase, `useCanvasInteractions` updates either `draftElement` or live `elements` for smooth 60fps feedback without bloating undo history. Only when the pointer gesture completes does it call `onCommitElements(...)`, which pushes a single snapshot onto `history` (capped at `MAX_HISTORY_STEPS = 50`).
3. **Viewport-Locked UI vs. Canvas Transform**: All UI overlays (`TopMenu`, `TopToolbar`, `PropertiesPanel`, `BottomControls`) use fixed positioning outside the canvas transform. Zooming (`zoom`) and panning (`pan`) apply strictly inside `WhiteboardCanvas`'s 2D context transform (`ctx.translate(pan.x, pan.y); ctx.scale(zoom, zoom)`), while `useKeyboardShortcuts` and `useCanvasInteractions` intercept `Ctrl/Cmd` zoom gestures so the UI shell stays at a fixed size.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `H` | Hand (Pan) tool |
| `V` | Selection tool |
| `R` | Rectangle tool |
| `D` | Diamond tool |
| `O` | Ellipse / Circle tool |
| `A` | Arrow tool |
| `L` | Line tool |
| `P` | Pen (Draw) tool |
| `T` | Text tool |
| `N` | Sticky Note tool |
| `E` | Eraser tool |
| `Space` + Drag | Temporary pan |
| `Shift` + Drag | Constrain square/circle or 45-degree line/arrow |
| `Double-Click` | Edit existing Text or Sticky Note |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Y` / `Ctrl/Cmd + Shift + Z` | Redo |
| `Ctrl/Cmd + D` | Duplicate selected element |
| `Delete` / `Backspace` | Delete selected element |
| `Ctrl/Cmd + +` / `-` / `0` | Zoom in / Zoom out / Reset canvas zoom |
| `Ctrl/Cmd + Wheel` | Zoom canvas at cursor |
