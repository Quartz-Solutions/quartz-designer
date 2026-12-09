import { createElement, createTemplate, type Template, type TextElement } from '@quartz-solutions/designer-core'

/** A gold landscape certificate in English and Arabic. */
export function sampleCertificate(): Template {
  const t = createTemplate({ kind: 'certificate' })
  t.page.background.color = '#f8f4eb'
  const text = (name: string, en: string, ar: string, y: number, h: number, size: number, weight: 400 | 700, color: string): TextElement => {
    const el = createElement('text', t) as TextElement
    Object.assign(el, { name, xMm: 30, yMm: y, wMm: 237, hMm: h })
    el.content = { en, ar }
    el.style = { ...el.style, fontSize: size, fontWeight: weight, color }
    return el
  }
  const border = createElement('shape', t)
  if (border.type === 'shape') Object.assign(border, { name: 'Border', shape: 'rect', xMm: 7, yMm: 7, wMm: 283, hMm: 196, stroke: '#9a5d16', strokeWidthMm: 1.6, borderStyle: 'double', locked: true })
  const logo = createElement('logo', t)
  Object.assign(logo, { xMm: 128.5, yMm: 18, wMm: 40, hMm: 16 })
  const qr = createElement('qr', t)
  Object.assign(qr, { xMm: 246, yMm: 152, wMm: 28, hMm: 28 })
  const sig = createElement('signature', t)
  if (sig.type === 'signature') Object.assign(sig, { xMm: 30, yMm: 152, wMm: 64, hMm: 28, caption: { en: 'Omar Haddad · CISO', ar: 'عمر حداد · مدير أمن المعلومات' } })
  const code = text('Certificate code', 'Code {{certificate.code}}', 'الرمز {{certificate.code}}', 182, 6, 8, 400, '#6b7280')
  Object.assign(code, { xMm: 200, wMm: 74 })
  code.style.align = 'end'
  t.elements.push(
    border,
    logo,
    text('Title', 'CERTIFICATE OF COMPLETION', 'شهادة إتمام', 44, 18, 30, 700, '#1f2937'),
    text('Lead line', 'This certifies that', 'نشهد بأن', 68, 9, 13, 400, '#4b5563'),
    text('Recipient name', '{{recipient.name}}', '{{recipient.name}}', 80, 20, 30, 700, '#9a5d16'),
    text('Activity', 'has completed {{activity.title}} on {{issued_at}}', 'قد أتمّ {{activity.title}} بتاريخ {{issued_at}}', 104, 16, 13, 400, '#374151'),
    sig,
    qr,
    code,
  )
  return t
}

/** Demo upload: keeps the file in the browser. A real app sends it to its server. */
export async function uploadInBrowser(file: File): Promise<{ id: string; url: string }> {
  return { id: `local_${Date.now()}`, url: URL.createObjectURL(file) }
}

/** Served by the demo (public/). The renderer accepts http(s) and same-site URLs, never SVG data URLs. */
export const LOGO = `${typeof location !== 'undefined' ? location.origin : ''}/logo.svg`
/** The same wordmark for dark backgrounds. */
export const LOGO_LIGHT = `${typeof location !== 'undefined' ? location.origin : ''}/logo-light.svg`
/** A sample signature image, known to the designer as the asset 'demo-signature'. */
export const DEMO_ASSETS: Record<string, string> = {
  'demo-signature': `${typeof location !== 'undefined' ? location.origin : ''}/signature.svg`,
  'demo-logo-light': LOGO_LIGHT,
  'demo-signature-light': `${typeof location !== 'undefined' ? location.origin : ''}/signature-light.svg`,
}
