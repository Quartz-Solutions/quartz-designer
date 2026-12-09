/**
 * The Quartz template format. Every length is in millimetres so a design
 * prints at the same size on any screen, printer or PDF engine.
 */

export type Locale = string

/** Text per language, e.g. { en: 'Certificate', ar: 'شهادة' }. */
export type LocalizedText = Record<Locale, string>

export type PageSize = 'A4' | 'A5' | 'A6' | 'Letter' | 'CR80' | 'custom'
export type Orientation = 'portrait' | 'landscape'

export interface PageBackground {
  /** CSS colour, #rgb / #rrggbb / #rrggbbaa. */
  color: string
  /** Asset id of a background image, resolved by the host. */
  assetId: string | null
}

export interface Page {
  size: PageSize
  orientation: Orientation
  widthMm: number
  heightMm: number
  background: PageBackground
  /** Mirror horizontal positions for right-to-left languages. */
  mirrorRtl: boolean
}

export type ElementType = 'text' | 'image' | 'logo' | 'signature' | 'qr' | 'shape'

export interface BaseElement {
  id: string
  type: ElementType
  /** Shown in the layers list. */
  name: string
  xMm: number
  yMm: number
  wMm: number
  hMm: number
  /** Degrees, clockwise. */
  rotation: number
  locked: boolean
  hidden: boolean
}

export type TextAlign = 'start' | 'center' | 'end'
export type TextFit = 'shrink' | 'wrap'

export interface TextStyle {
  fontFamily: string
  /** Points. */
  fontSize: number
  fontWeight: 400 | 500 | 600 | 700
  italic: boolean
  color: string
  align: TextAlign
  lineHeight: number
  letterSpacing: number
  fit: TextFit
}

export interface TextElement extends BaseElement {
  type: 'text'
  /** May hold {{variables}}. */
  content: LocalizedText
  style: TextStyle
}

export type ImageFit = 'contain' | 'cover'

export interface ImageElement extends BaseElement {
  type: 'image'
  assetId: string | null
  fit: ImageFit
  opacity: number
}

/** The organisation logo, supplied by the host at render time. */
export interface LogoElement extends BaseElement {
  type: 'logo'
  fit: ImageFit
}

export interface SignatureElement extends BaseElement {
  type: 'signature'
  assetId: string | null
  /** Name and title under the line, per language. */
  caption: LocalizedText
  style: Pick<TextStyle, 'fontFamily' | 'fontSize' | 'color'>
}

export interface QrElement extends BaseElement {
  type: 'qr'
  /** Usually {{certificate.verify_url}}. */
  value: string
  color: string
  background: string
}

export type ShapeKind = 'rect' | 'line' | 'ellipse'
export type BorderStyle = 'solid' | 'double' | 'dashed'

export interface ShapeElement extends BaseElement {
  type: 'shape'
  shape: ShapeKind
  stroke: string | null
  strokeWidthMm: number
  borderStyle: BorderStyle
  fill: string | null
  radiusMm: number
}

export type DesignElement = TextElement | ImageElement | LogoElement | SignatureElement | QrElement | ShapeElement

export interface Template {
  schemaVersion: 1
  /** What the design is for; free text such as 'certificate' or 'pass'. */
  kind: string
  page: Page
  locales: Locale[]
  defaultLocale: Locale
  /** Bottom first: later elements draw on top. */
  elements: DesignElement[]
}

/** Values for {{variables}}: plain strings, or per-language strings. */
export type VariableData = Record<string, string | LocalizedText | number | null | undefined>

export interface VariableDefinition {
  key: string
  label: LocalizedText
  /** Shown in the editor's sample preview. */
  sample: LocalizedText | string
}

/** Turns an asset id into a URL the renderer may load. */
export type AssetResolver = (assetId: string) => string | null
