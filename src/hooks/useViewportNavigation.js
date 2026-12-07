import { useEffect, useState } from 'react'

// Handles Spacebar panning, wheel zoom/pan, and screen-to-world coordinate conversion
export function useViewportNavigation({
  canvasRef,
  pan,
  zoom,
  isTyping,
  onPanChange,
  onZoomChange,
}) {
  const [spacePressed, setSpacePressed] = useState(false)

  // Track Spacebar for temporary pan
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.code === 'Space' &&
        !isTyping &&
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
  }, [isTyping])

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

  // Converts viewport client coordinates into world canvas coordinates and local screen offsets
  const screenToWorld = (clientX, clientY) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
      sx: clientX - rect.left,
      sy: clientY - rect.top,
    }
  }

  return { spacePressed, screenToWorld }
}
