import type { DesignElement, Template } from './types'
import { variablesIn } from './variables'

export interface ValidationIssue {
  /** JSON path, e.g. elements[2].content.ar */
  path: string
  code: 'required' | 'type' | 'range' | 'unknown_variable' | 'off_page' | 'duplicate_id' | 'colour' | 'locale'
  message: string
}

export interface ValidationResult {
  valid: boolean
  issues: ValidationIssue[]
}

export interface ValidateOptions {
  /** Variable keys the host can fill; omit to allow any key. */
  variables?: string[]
  /** Largest allowed template, in elements. */
  maxElements?: number
}

const COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const TYPES = ['text', 'image', 'logo', 'signature', 'qr', 'shape']
const FONT = /^[A-Za-z0-9 \-]{1,60}$/

/**
 * Checks a template before it is saved, imported or rendered. Hosts run it on
 * the server too: a template from a file or a request is untrusted.
 */
export function validateTemplate(input: unknown, options: ValidateOptions = {}): ValidationResult {
  const issues: ValidationIssue[] = []
  const add = (path: string, code: ValidationIssue['code'], message: string) => issues.push({ path, code, message })
  const t = input as Partial<Template> | null

  if (!t || typeof t !== 'object') return { valid: false, issues: [{ path: '', code: 'type', message: 'The template must be an object.' }] }
  if (t.schemaVersion !== 1) add('schemaVersion', 'type', 'Only schema version 1 is supported.')
  if (typeof t.kind !== 'string' || !t.kind) add('kind', 'required', 'The kind is required.')

  const page = t.page
  if (!page || typeof page !== 'object') {
    add('page', 'required', 'The page is required.')
  } else {
    for (const k of ['widthMm', 'heightMm'] as const) {
      if (!isNum(page[k]) || page[k] < 20 || page[k] > 1200) add(`page.${k}`, 'range', 'The page must be between 20 and 1200 mm.')
    }
    if (!page.background || !COLOUR.test(String(page.background.color))) add('page.background.color', 'colour', 'Use a hex colour such as #ffffff.')
    if (page.background && !assetOk(page.background.assetId)) add('page.background.assetId', 'type', 'Asset ids use letters, digits, - and _ only.')
  }

  const locales = Array.isArray(t.locales) ? t.locales : []
  if (!locales.length || !locales.every((l) => typeof l === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(l))) add('locales', 'locale', 'List at least one language code such as en or ar.')
  if (typeof t.defaultLocale !== 'string' || !locales.includes(t.defaultLocale)) add('defaultLocale', 'locale', 'The default language must be one of the languages.')

  if (!Array.isArray(t.elements)) {
    add('elements', 'required', 'The elements list is required.')
    return { valid: false, issues }
  }
  if (t.elements.length > (options.maxElements ?? 200)) add('elements', 'range', 'Too many elements.')

  const ids = new Set<string>()
  t.elements.forEach((el: DesignElement, i: number) => {
    const p = `elements[${i}]`
    if (!el || typeof el !== 'object' || !TYPES.includes(el.type)) return add(p, 'type', 'Unknown element type.')
    if (typeof el.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(el.id)) add(`${p}.id`, 'required', 'Each element needs an id.')
    else if (ids.has(el.id)) add(`${p}.id`, 'duplicate_id', 'Two elements share an id.')
    else ids.add(el.id)
    for (const k of ['xMm', 'yMm', 'wMm', 'hMm', 'rotation'] as const) if (!isNum(el[k])) add(`${p}.${k}`, 'type', 'Must be a number.')
    if (page && isNum(el.xMm) && isNum(el.wMm) && isNum(el.yMm) && isNum(el.hMm)) {
      const outside = el.xMm + el.wMm < 0 || el.yMm + el.hMm < 0 || el.xMm > page.widthMm || el.yMm > page.heightMm
      if (outside) add(p, 'off_page', 'The element is outside the page.')
      if (el.wMm <= 0 || (el.hMm <= 0 && el.type !== 'shape')) add(p, 'range', 'Width and height must be above zero.')
    }

    const checkText = (text: unknown, path: string) => {
      if (typeof text !== 'string') return add(path, 'type', 'Must be text.')
      if (text.length > 2000) add(path, 'range', 'The text is too long.')
      if (options.variables) for (const key of variablesIn(text)) if (!options.variables.includes(key)) add(path, 'unknown_variable', `Unknown variable {{${key}}}.`)
    }
    if (el.type === 'text' || el.type === 'signature') {
      const localized = el.type === 'text' ? el.content : el.caption
      const key = el.type === 'text' ? 'content' : 'caption'
      if (!localized || typeof localized !== 'object') add(`${p}.${key}`, 'required', 'The text is required.')
      else for (const l of locales) checkText(localized[l] ?? '', `${p}.${key}.${l}`)
      const style = el.style
      if (!style || !FONT.test(String(style.fontFamily))) add(`${p}.style.fontFamily`, 'type', 'Use a plain font name.')
      if (!style || !isNum(style.fontSize) || style.fontSize < 4 || style.fontSize > 200) add(`${p}.style.fontSize`, 'range', 'Font size must be 4–200 pt.')
      if (!style || !COLOUR.test(String(style.color))) add(`${p}.style.color`, 'colour', 'Use a hex colour.')
    }
    if ((el.type === 'image' || el.type === 'signature') && !assetOk(el.assetId)) add(`${p}.assetId`, 'type', 'Asset ids use letters, digits, - and _ only.')
    if (el.type === 'qr') {
      checkText(el.value, `${p}.value`)
      if (!COLOUR.test(String(el.color)) || !COLOUR.test(String(el.background))) add(p, 'colour', 'Use hex colours.')
    }
    if (el.type === 'shape') {
      if (el.stroke !== null && !COLOUR.test(String(el.stroke))) add(`${p}.stroke`, 'colour', 'Use a hex colour.')
      if (el.fill !== null && !COLOUR.test(String(el.fill))) add(`${p}.fill`, 'colour', 'Use a hex colour.')
    }
  })

  return { valid: issues.length === 0, issues }
}

const ASSET_ID = /^[A-Za-z0-9_-]{1,64}$/
function assetOk(v: unknown): boolean {
  return v === null || v === undefined || (typeof v === 'string' && ASSET_ID.test(v))
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}
