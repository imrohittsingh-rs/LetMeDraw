import { useEffect } from 'react'
import { TOP_TOOLS } from '../constants/canvasDefaults'

// Registers global keyboard shortcuts for zoom, history, selection, and tool switching
export function useKeyboardShortcuts({
  hasSelection,
  onUndo,
  onRedo,
  onSelectAll,
  onClearSelection,
  onDuplicateSelected,
  onDeleteSelected,
  onSelectTool,
  onInsertImage,
  onOpenIconPicker,
  onOpenShapePicker,
  onToggleToolLock,
  onZoomBy,
  onResetView,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Modifier key - Detects Cmd (Mac) or Ctrl (Windows/Linux).
      const mod = event.ctrlKey || event.metaKey

      // Intercept browser zoom shortcuts everywhere so only the canvas zooms,
      // keeping the sidebar and top toolbars at a fixed size.
      if (
        mod &&
        (event.key === '=' || event.key === '+' || event.code === 'NumpadAdd')
      ) {
        event.preventDefault()
        onZoomBy(0.1)
        return
      }
      if (
        mod &&
        (event.key === '-' ||
          event.key === '_' ||
          event.code === 'NumpadSubtract')
      ) {
        event.preventDefault()
        onZoomBy(-0.1)
        return
      }
      if (mod && event.key === '0') {
        event.preventDefault()
        onResetView()
        return
      }

      const target = event.target
      if (
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLInputElement &&
          target.type !== 'range' &&
          target.type !== 'color')
      ) {
        return
      }

      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          onRedo()
        } else {
          onUndo()
        }
        return
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        onRedo()
        return
      }
      if (mod && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        onDuplicateSelected()
        return
      }
      if (mod && event.key.toLowerCase() === 'a') {
        event.preventDefault()
        onSelectAll?.()
        return
      }

      if (event.key === 'Escape') {
        if (hasSelection) {
          event.preventDefault()
          onClearSelection?.()
        }
        return
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (hasSelection) {
          event.preventDefault()
          onDeleteSelected()
        }
        return
      }

      if (!mod && !event.altKey && event.shiftKey && event.key.toUpperCase() === 'I') {
        event.preventDefault()
        onInsertImage?.()
        return
      }

      if (mod || event.altKey || event.shiftKey) return

      const key = event.key.toUpperCase()
      if (key === 'Q') {
        event.preventDefault()
        onToggleToolLock?.()
        return
      }
      if (key === 'I') {
        event.preventDefault()
        onOpenIconPicker?.()
        return
      }
      if (key === 'S') {
        event.preventDefault()
        onOpenShapePicker?.()
        return
      }
      if (key === 'U') {
        onSelectTool('laser')
        return
      }
      const matched = TOP_TOOLS.find((tool) => tool.shortcut === key)
      if (matched) {
        onSelectTool(matched.id)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    hasSelection,
    onClearSelection,
    onDeleteSelected,
    onDuplicateSelected,
    onInsertImage,
    onOpenIconPicker,
    onOpenShapePicker,
    onSelectAll,
    onToggleToolLock,
    onRedo,
    onResetView,
    onSelectTool,
    onUndo,
    onZoomBy,
  ])
}
