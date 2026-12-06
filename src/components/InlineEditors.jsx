export function InlineEditors({
  textDraft,
  noteDraft,
  editingNote,
  textInputRef,
  noteInputRef,
  styleProps,
  zoom,
  pan,
  onChangeTextDraft,
  onChangeNoteDraft,
  onCommitTextDraft,
  onCancelTextDraft,
  onCommitNoteDraft,
}) {
  const fontSize = Math.max(16, (styleProps.strokeWidth || 3) * 5 + 8)

  return (
    <>
      {textDraft && (
        <textarea
          ref={textInputRef}
          value={textDraft.value}
          onChange={(e) => onChangeTextDraft(e.target.value)}
          onBlur={onCommitTextDraft}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onCancelTextDraft()
            } else if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              onCommitTextDraft()
            }
          }}
          placeholder="Type..."
          rows={1}
          style={{
            left: `${textDraft.sx}px`,
            top: `${textDraft.sy}px`,
            color: styleProps.strokeColor,
            fontSize: `${fontSize * zoom}px`,
            fontFamily:
              '"Segoe Print", "Bradley Hand", "Assistant", sans-serif',
          }}
          className="fixed z-30 min-w-[120px] bg-transparent border border-[#5b57d1]/50 rounded px-1 py-0.5 outline-none resize-none leading-tight"
        />
      )}

      {noteDraft && editingNote && (
        <textarea
          ref={noteInputRef}
          value={noteDraft.value}
          onChange={(e) => onChangeNoteDraft(e.target.value)}
          onBlur={onCommitNoteDraft}
          onKeyDown={(e) => {
            if (
              e.key === 'Escape' ||
              ((e.ctrlKey || e.metaKey) && e.key === 'Enter')
            ) {
              e.preventDefault()
              onCommitNoteDraft()
            }
          }}
          placeholder="Write a note..."
          style={{
            left: `${editingNote.x * zoom + pan.x + 16 * zoom}px`,
            top: `${editingNote.y * zoom + pan.y + 16 * zoom}px`,
            width: `${Math.max(80, (editingNote.width - 32) * zoom)}px`,
            height: `${Math.max(48, (editingNote.height - 54) * zoom)}px`,
            color: editingNote.strokeColor || '#1e1e1e',
            fontSize: `${15 * zoom}px`,
            fontFamily:
              '"Assistant", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          }}
          className="absolute z-30 bg-transparent border-0 outline-none resize-none leading-[1.4] placeholder:text-black/35"
        />
      )}
    </>
  )
}
