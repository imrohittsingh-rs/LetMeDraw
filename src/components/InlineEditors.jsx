import { getFontFamilyCss, measureTextBox } from '../utils/textUtils'

export function InlineEditors({
  textDraft,
  noteDraft,
  editingNote,
  editingText,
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
  const activeTextStyle = editingText || styleProps
  const textFontSize = activeTextStyle.fontSize || 20
  const lineCount = textDraft ? Math.max(1, textDraft.value.split('\n').length) : 1
  const measured = textDraft
    ? measureTextBox(textDraft.value || ' ', activeTextStyle)
    : null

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
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault()
              onCommitTextDraft()
            }
          }}
          wrap="off"
          style={{
            left: `${(textDraft.wx - 4) * zoom + pan.x}px`,
            top: `${(textDraft.wy - 2) * zoom + pan.y}px`,
            width: `${Math.max(120, measured.width + 24) * zoom}px`,
            height: `${(lineCount * textFontSize * 1.3 + 8) * zoom}px`,
            padding: `${2 * zoom}px ${4 * zoom}px`,
            color: activeTextStyle.strokeColor || '#1e1e1e',
            backgroundColor:
              (editingText
                ? editingText.backgroundColor
                : styleProps.textBackgroundColor) || 'transparent',
            opacity: (activeTextStyle.opacity ?? 100) / 100,
            fontSize: `${textFontSize * zoom}px`,
            fontFamily: getFontFamilyCss(activeTextStyle.fontFamily),
            fontWeight: activeTextStyle.fontWeight === 'bold' ? 700 : 500,
            fontStyle:
              activeTextStyle.fontStyle === 'italic' ? 'italic' : 'normal',
            textAlign: activeTextStyle.textAlign || 'left',
            lineHeight: 1.3,
            transform: editingText?.angle
              ? `rotate(${editingText.angle}rad)`
              : undefined,
            transformOrigin: 'center center',
          }}
          className="absolute z-30 border border-[#5b57d1]/50 rounded outline-none resize-none overflow-hidden"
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
