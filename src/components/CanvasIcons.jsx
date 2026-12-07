import { isShapeType } from '../constants/shapesCatalog'
import { ShapeGlyph } from './ShapePicker'
import { BsArrowRight, BsCursor, BsCursorFill } from 'react-icons/bs'
import { FaArrowsRotate, FaNoteSticky, FaRegNoteSticky } from 'react-icons/fa6'
import {
  LuActivity,
  LuAlignCenter,
  LuAlignLeft,
  LuAlignRight,
  LuArrowDown,
  LuArrowDownToLine,
  LuArrowUp,
  LuArrowUpToLine,
  LuBold,
  LuCode,
  LuCopy,
  LuDownload,
  LuEllipsisVertical,
  LuGrid2X2,
  LuImage,
  LuItalic,
  LuLock,
  LuLockOpen,
  LuMenu,
  LuMinus,
  LuMousePointerClick,
  LuPencil,
  LuPlus,
  LuRedo2,
  LuSearch,
  LuShapes,
  LuSlidersHorizontal,
  LuSpline,
  LuTrash2,
  LuUndo2,
  LuX,
} from 'react-icons/lu'
import {
  PiCircle,
  PiCircleFill,
  PiDiamond,
  PiDiamondFill,
  PiEraser,
  PiEraserFill,
  PiHandPalm,
  PiHandPalmFill,
  PiMinus,
  PiSquare,
  PiSquareFill,
  PiTextT,
  PiTextTFill,
  PiTriangle,
  PiTriangleFill,
} from 'react-icons/pi'
import { RiPencilFill, RiPencilLine } from 'react-icons/ri'
import {
  TbBorderCornerRounded,
  TbBorderCornerSquare,
  TbGridPattern,
  TbLineDashed,
  TbLineDotted,
  TbScribble,
  TbSquareFilled,
  TbTexture,
} from 'react-icons/tb'

export {
  LuArrowDown as ArrowDownIcon,
  LuArrowDownToLine as SendToBackIcon,
  LuArrowUp as ArrowUpIcon,
  LuArrowUpToLine as BringToFrontIcon,
  LuBold as BoldIcon,
  LuCopy as CopyIcon,
  LuDownload as DownloadIcon,
  LuEllipsisVertical as MoreVerticalIcon,
  LuGrid2X2 as GridIcon,
  LuImage as ImageIcon,
  LuItalic as ItalicIcon,
  LuLock as LockIcon,
  LuLockOpen as UnlockIcon,
  LuMenu as MenuIcon,
  LuMinus as MinusIcon,
  LuMousePointerClick as LaserIcon,
  LuPlus as PlusIcon,
  LuRedo2 as RedoIcon,
  FaArrowsRotate as RotateIcon,
  LuSearch as SearchIcon,
  LuShapes as IconsIcon,
  LuSlidersHorizontal as SlidersIcon,
  LuTrash2 as TrashIcon,
  LuUndo2 as UndoIcon,
  LuX as CloseIcon,
  TbScribble as ScribbleIcon,
}

// Whiteboard tools
export function ToolIcon({ toolId, active = false, size = 17, className }) {
  const map = {
    hand: active ? PiHandPalmFill : PiHandPalm,
    select: active ? BsCursorFill : BsCursor,
    rectangle: active ? PiSquareFill : PiSquare,
    diamond: active ? PiDiamondFill : PiDiamond,
    triangle: active ? PiTriangleFill : PiTriangle,
    circle: active ? PiCircleFill : PiCircle,
    arrow: BsArrowRight,
    line: PiMinus,
    pen: active ? RiPencilFill : RiPencilLine,
    text: active ? PiTextTFill : PiTextT,
    note: active ? FaNoteSticky : FaRegNoteSticky,
    eraser: active ? PiEraserFill : PiEraser,
  }
  if (!map[toolId] && isShapeType(toolId)) {
    return <ShapeGlyph shapeId={toolId} active={active} size={size} className={className} />
  }
  const Icon = map[toolId] ?? (active ? RiPencilFill : RiPencilLine)
  return <Icon size={size} className={className} aria-hidden="true" />
}

// Arrow types - sharp, curved, elbow
export function ArrowTypeIcon({ typeId, size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {typeId === 'curved' ? (
        <>
          <path d="M2.5 12.5 C4.5 5.5, 9.5 4.5, 13.5 3.5" />
          <path d="M9.8 2.6 L13.5 3.5 L11.5 6.8" />
        </>
      ) : typeId === 'elbow' ? (
        <>
          <path d="M2.5 12.5 H8 V3.5 H13.5" />
          <path d="M10.8 1.5 L13.5 3.5 L10.8 5.5" />
        </>
      ) : (
        <>
          <path d="M2.5 12.5 L13.5 3.5" />
          <path d="M9.7 3.2 L13.5 3.5 L12.4 7.1" />
        </>
      )}
    </svg>
  )
}

// Fill patterns
export function FillIcon({ styleId, size = 16, className }) {
  const map = {
    hachure: TbTexture,
    'cross-hatch': TbGridPattern,
    solid: TbSquareFilled,
  }
  const Icon = map[styleId] ?? TbTexture
  return <Icon size={size} className={className} aria-hidden="true" />
}

// Stroke thickness
export function StrokeWidthIcon({ widthId, size = 16, className }) {
  const strokeMap = {
    thin: 1.5,
    medium: 2.5,
    bold: 3.75,
  }
  return (
    <LuMinus
      size={size}
      strokeWidth={strokeMap[widthId] ?? 2.5}
      className={className}
      aria-hidden="true"
    />
  )
}

// Strokes - Solid, dashed, dotted 
export function StrokeStyleIcon({ styleId, size = 16, className }) {
  const map = {
    solid: LuMinus,
    dashed: TbLineDashed,
    dotted: TbLineDotted,
  }
  const Icon = map[styleId] ?? LuMinus
  return <Icon size={size} className={className} aria-hidden="true" />
}

// Drawing roughness
export function SloppinessIcon({ level, size = 16, className }) {
  const map = {
    0: LuSpline,
    1: LuActivity,
    2: TbScribble,
  }
  const Icon = map[level] ?? LuActivity
  return <Icon size={size} className={className} aria-hidden="true" />
}

// Edges - sharp, round
export function EdgesIcon({ edgeId, size = 16, className }) {
  const map = {
    sharp: TbBorderCornerSquare,
    round: TbBorderCornerRounded,
  }
  const Icon = map[edgeId] ?? TbBorderCornerRounded
  return <Icon size={size} className={className} aria-hidden="true" />
}

// Font family icons
export function FontFamilyIcon({ familyId, size = 16 }) {
  if (familyId === 'hand') return <LuPencil size={size} aria-hidden="true" />
  if (familyId === 'mono') return <LuCode size={size} aria-hidden="true" />
  if (familyId === 'serif') {
    return (
      <span className="font-serif font-semibold text-[15px] leading-none" aria-hidden="true">
        A
      </span>
    )
  }
  return (
    <span className="font-sans font-medium text-[15px] leading-none" aria-hidden="true">
      A
    </span>
  )
}

// Text alignment icons
export function TextAlignIcon({ align, size = 16 }) {
  const map = {
    left: LuAlignLeft,
    center: LuAlignCenter,
    right: LuAlignRight,
  }
  const Icon = map[align] ?? LuAlignLeft
  return <Icon size={size} aria-hidden="true" />
}
