import { createPage } from './pages'
import type { DesignElement, ElementType, Locale, Orientation, PageSize, Template, TextStyle } from './types'

let counter = 0
/** A short id, unique within a template. */
export function newId(prefix = 'el'): string {
  counter = (counter + 1) % 1_000_000
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export const DEFAULT_TEXT_STYLE: TextStyle = {
  fontFamily: 'Cairo',
  fontSize: 16,
  fontWeight: 400,
  italic: false,
  color: '#1f2937',
  align: 'center',
  lineHeight: 1.25,
  letterSpacing: 0,
  fit: 'shrink',
}

export function createTemplate(options: { kind?: string; size?: PageSize; orientation?: Orientation; locales?: Locale[] } = {}): Template {
  const locales = options.locales ?? ['en', 'ar']
  return {
    schemaVersion: 1,
    kind: options.kind ?? 'certificate',
    page: createPage(options.size ?? 'A4', options.orientation ?? 'landscape'),
    locales,
    defaultLocale: locales[0] ?? 'en',
    elements: [],
  }
}

const NAMES: Record<ElementType, string> = { text: 'Text', image: 'Image', logo: 'Logo', signature: 'Signature', qr: 'QR code', shape: 'Shape' }

/** A new element of a type, centred on the page, with sensible defaults. */
export function createElement(type: ElementType, template: Template, at?: { xMm: number; yMm: number }): DesignElement {
  const size: Record<ElementType, [number, number]> = { text: [90, 14], image: [40, 30], logo: [40, 18], signature: [60, 26], qr: [28, 28], shape: [120, 0.8] }
  const [w, h] = size[type]
  const base = {
    id: newId(type),
    name: NAMES[type],
    xMm: at?.xMm ?? round((template.page.widthMm - w) / 2),
    yMm: at?.yMm ?? round((template.page.heightMm - h) / 2),
    wMm: w,
    hMm: h,
    rotation: 0,
    locked: false,
    hidden: false,
  }
  const text = (en: string, ar: string) => Object.fromEntries(template.locales.map((l) => [l, l === 'ar' ? ar : en]))
  switch (type) {
    case 'text':
      return { ...base, type, content: text('New text', 'نص جديد'), style: { ...DEFAULT_TEXT_STYLE } }
    case 'image':
      return { ...base, type, assetId: null, fit: 'contain', opacity: 1 }
    case 'logo':
      return { ...base, type, fit: 'contain' }
    case 'signature':
      return { ...base, type, assetId: null, caption: text('Name · Title', 'الاسم · المسمى'), style: { fontFamily: 'Cairo', fontSize: 9, color: '#374151' } }
    case 'qr':
      return { ...base, type, value: '{{certificate.verify_url}}', color: '#111111', background: '#ffffff' }
    case 'shape':
      return { ...base, type, shape: 'line', stroke: '#c9a227', strokeWidthMm: 0.6, borderStyle: 'solid', fill: null, radiusMm: 0 }
  }
}

export function round(n: number, step = 0.1): number {
  return Number((Math.round(n / step) * step).toFixed(2)) || 0
}

/** A deep copy that keeps the template a plain JSON value. */
export function cloneTemplate(template: Template): Template {
  return JSON.parse(JSON.stringify(template)) as Template
}
