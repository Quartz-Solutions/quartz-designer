import type { Locale, VariableData, VariableDefinition } from './types'

/** {{ key }} where key is dotted lowercase words, e.g. recipient.name. */
export const VARIABLE_PATTERN = /\{\{\s*([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)*)\s*\}\}/g

/** The variable keys used in a piece of text, in order, without repeats. */
export function variablesIn(text: string): string[] {
  const keys: string[] = []
  for (const match of text.matchAll(VARIABLE_PATTERN)) {
    const key = match[1]!
    if (!keys.includes(key)) keys.push(key)
  }
  return keys
}

/** The value of one variable in a language, or null when it has none. */
export function variableValue(data: VariableData, key: string, locale: Locale, fallbackLocale?: Locale): string | null {
  const value = data[key]
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return value[locale] ?? (fallbackLocale ? value[fallbackLocale] : undefined) ?? null
}

export type Piece = { kind: 'text'; text: string } | { kind: 'variable'; key: string; value: string | null }

/** Splits text into plain parts and variables, with each variable's value. */
export function splitVariables(text: string, data: VariableData, locale: Locale, fallbackLocale?: Locale): Piece[] {
  const pieces: Piece[] = []
  let last = 0
  for (const match of text.matchAll(VARIABLE_PATTERN)) {
    const at = match.index ?? 0
    if (at > last) pieces.push({ kind: 'text', text: text.slice(last, at) })
    const key = match[1]!
    pieces.push({ kind: 'variable', key, value: variableValue(data, key, locale, fallbackLocale) })
    last = at + match[0].length
  }
  if (last < text.length) pieces.push({ kind: 'text', text: text.slice(last) })
  return pieces
}

/** Sample values of a variable list, ready to preview a design. */
export function sampleData(definitions: VariableDefinition[]): VariableData {
  return Object.fromEntries(definitions.map((d) => [d.key, d.sample]))
}

/** A starting list for certificates. Hosts pass their own list. */
export const CERTIFICATE_VARIABLES: VariableDefinition[] = [
  { key: 'recipient.name', label: { en: 'Recipient name', ar: 'اسم المستلم' }, sample: { en: 'Lina Haddad', ar: 'لينا حداد' } },
  { key: 'recipient.first_name', label: { en: 'First name', ar: 'الاسم الأول' }, sample: { en: 'Lina', ar: 'لينا' } },
  { key: 'recipient.last_name', label: { en: 'Last name', ar: 'اسم العائلة' }, sample: { en: 'Haddad', ar: 'حداد' } },
  { key: 'activity.title', label: { en: 'Activity title', ar: 'عنوان النشاط' }, sample: { en: 'Security Awareness Day', ar: 'يوم التوعية الأمنية' } },
  { key: 'activity.type', label: { en: 'Activity type', ar: 'نوع النشاط' }, sample: { en: 'Event', ar: 'فعالية' } },
  { key: 'score', label: { en: 'Score', ar: 'الدرجة' }, sample: { en: '92%', ar: '٩٢٪' } },
  { key: 'issued_at', label: { en: 'Issue date', ar: 'تاريخ الإصدار' }, sample: { en: '9 December 2026', ar: '٩ ديسمبر ٢٠٢٦' } },
  { key: 'certificate.code', label: { en: 'Certificate code', ar: 'رمز الشهادة' }, sample: '7K3F-9QWD-2M8T-XR4C' },
  { key: 'certificate.verify_url', label: { en: 'Verification link', ar: 'رابط التحقق' }, sample: 'https://example.com/verify/7K3F9QWD2M8TXR4C' },
  { key: 'organization.name', label: { en: 'Organisation name', ar: 'اسم الجهة' }, sample: { en: 'CyberX', ar: 'سايبر إكس' } },
]
