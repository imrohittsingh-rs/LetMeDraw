import { useEffect } from 'react'

// Invokes onClose when a pointerdown occurs outside the referenced element
export function useOutsideClick(ref, active, onClose) {
  useEffect(() => {
    if (!active) return
    const handleOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        onClose()
      }
    }
    window.addEventListener('pointerdown', handleOutside)
    return () => window.removeEventListener('pointerdown', handleOutside)
  }, [active, onClose, ref])
}
