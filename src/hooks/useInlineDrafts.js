import { useEffect, useRef, useState } from 'react'
import { measureTextBox } from '../utils/textUtils'

export function useInlineDrafts({
  elements,
  styleProps,
  onSelectElements,
  onCommitElements,
  onAutoSwitchToSelect,
}) {
  const textInputRef = useRef(null)
  const noteInputRef = useRef(null)
  const suppressNextPointerDownRef = useRef(false)

  const [textDraft, setTextDraft] = useState(null)
  const [noteDraft, setNoteDraft] = useState(null)

  useEffect(() => {
    if (textDraft && textInputRef.current) {
      textInputRef.current.focus()
    }
  }, [textDraft])

  useEffect(() => {
    if (noteDraft && noteInputRef.current) {
      noteInputRef.current.focus()
    }
  }, [noteDraft])

  const commitTextDraft = () => {
    if (!textDraft) return
    suppressNextPointerDownRef.current = true
    setTimeout(() => {
      suppressNextPointerDownRef.current = false
    }, 0)

    const trimmed = textDraft.value.trim()
    if (textDraft.id) {
      if (!trimmed) {
        onCommitElements(elements.filter((el) => el.id !== textDraft.id))
        onSelectElements([])
      } else {
        onCommitElements(
          elements.map((el) => {
            if (el.id !== textDraft.id) return el
            const { width, height } = measureTextBox(textDraft.value, el)
            return { ...el, text: textDraft.value, width, height }
          }),
        )
      }
      setTextDraft(null)
      return
    }

    if (trimmed) {
      const { width, height } = measureTextBox(textDraft.value, styleProps)
      const newElement = {
        id: crypto.randomUUID(),
        type: 'text',
        x: textDraft.wx,
        y: textDraft.wy,
        width,
        height,
        angle: 0,
        text: textDraft.value,
        seed: Math.floor(Math.random() * 100000),
        ...styleProps,
        backgroundColor: styleProps.textBackgroundColor ?? 'transparent',
      }
      onCommitElements([...elements, newElement])
      onAutoSwitchToSelect(newElement.id)
    }
    setTextDraft(null)
  }

  const commitNoteDraft = () => {
    if (!noteDraft) return
    const target = elements.find((el) => el.id === noteDraft.id)
    if (target && target.text !== noteDraft.value) {
      onCommitElements(
        elements.map((el) =>
          el.id === noteDraft.id ? { ...el, text: noteDraft.value } : el,
        ),
      )
    }
    setNoteDraft(null)
  }

  return {
    textInputRef,
    noteInputRef,
    suppressNextPointerDownRef,
    textDraft,
    noteDraft,
    setTextDraft,
    setNoteDraft,
    commitTextDraft,
    commitNoteDraft,
  }
}
