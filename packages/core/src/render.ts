import { qrSvg } from './qr'
import type { AssetResolver, DesignElement, Locale, Template, VariableData } from './types'
import { splitVariables } from './variables'

/** Languages written right to left. */
export const RTL_LOCALES = ['ar', 'he', 'fa', 'ur']
export const isRtl = (locale: Locale) => RTL_LOCALES.includes(locale.split('-')[0]!)

export interface RenderOptions {
  locale: Locale
  /** Values for {{variables}}. */
  data?: VariableData
  /** 'design' shows variables as chips; 'final' fills them in. */
  mode?: 'design' | 'final'
  resolveAsset?: AssetResolver
  /** The organisation logo URL for logo elements. */
  logoUrl?: string | null
  /** Shown for an empty image in design mode. */
  placeholders?: { image?: string; logo?: string; signature?: string }
}

export interface DocumentOptions extends RenderOptions {
  /** Extra CSS, e.g. @font-face rules with embedded fonts. */
  css?: string
  title?: string
}

const SAFE_URL = /^(https?:\/\/[^\s"'()<>\\`]+|\/(?!\/)[^\s"'()<>\\`]*|blob:[^\s"'()<>\\`]+|data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)$/i

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

/**
 * A URL the page may load: http(s), a same-site path, blob: or a base64
 * image. The whole value is checked and may not hold quotes, brackets,
 * spaces or backslashes, so it is safe inside an attribute and in CSS url().
 */
export function safeUrl(url: string | null | undefined): string | null {
  return typeof url === 'string' && url.length <= 2_000_000 && SAFE_URL.test(url) ? url : null
}

/** CSS may never close the <style> element it is placed in: every < becomes the CSS escape \\3c. */
const safeCss = (css: string) => css.replace(/</g, '\\3c ')

const COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i
/** A hex colour, or the fallback: style values never carry anything else. */
const col = (c: string | null | undefined, fallback = 'transparent') => (c && COLOUR.test(c) ? c : fallback)
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback)
const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)

const mm = (n: number) => `${Number(num(n).toFixed(3))}mm`
const pt = (n: number) => `${Number(num(n, 12).toFixed(2))}pt`
const fontStack = (family: string) => `'${family.replace(/[^A-Za-z0-9 \-]/g, '')}', 'Cairo', 'Noto Naskh Arabic', 'Inter', system-ui, sans-serif`

/** Horizontal position after mirroring for a right-to-left page. */
export function displayX(el: DesignElement, template: Template, locale: Locale): number {
  return template.page.mirrorRtl && isRtl(locale) ? template.page.widthMm - el.xMm - el.wMm : el.xMm
}

/** The CSS that places an element's box on the page. */
export function boxStyle(el: DesignElement, template: Template, locale: Locale): string {
  return [
    'position:absolute',
    `left:${mm(displayX(el, template, locale))}`,
    `top:${mm(el.yMm)}`,
    `width:${mm(el.wMm)}`,
    `height:${mm(Math.max(el.hMm, 0.1))}`,
    num(el.rotation) ? `transform:rotate(${num(el.rotation)}deg)` : '',
    'box-sizing:border-box',
  ].filter(Boolean).join(';')
}

/** Text with its variables filled in (final) or shown as chips (design), escaped. */
function textHtml(text: string, options: RenderOptions, fallbackLocale: Locale): string {
  return splitVariables(text, options.data ?? {}, options.locale, fallbackLocale)
    .map((piece) => {
      if (piece.kind === 'text') return escapeHtml(piece.text)
      if (options.mode === 'final') return escapeHtml(piece.value ?? '')
      return piece.value !== null
        ? `<span class="qd-var" data-qd-var="${piece.key}">${escapeHtml(piece.value)}</span>`
        : `<span class="qd-var" data-qd-var="${piece.key}">{{${piece.key}}}</span>`
    })
    .join('')
    .replace(/\n/g, '<br>')
}

function placeholder(label: string | undefined, final: boolean): string {
  return final ? '' : `<div class="qd-placeholder">${escapeHtml(label ?? '')}</div>`
}

/** The inside of one element: what is drawn in its box. */
export function elementInnerHtml(el: DesignElement, template: Template, options: RenderOptions): string {
  const final = options.mode === 'final'
  const fallback = template.defaultLocale
  const resolve = (id: string | null) => (id && options.resolveAsset ? safeUrl(options.resolveAsset(id)) : null)

  switch (el.type) {
    case 'text': {
      const s = el.style
      const align = oneOf(s.align, ['start', 'center', 'end'] as const, 'center')
      const justify = align === 'center' ? 'center' : align === 'end' ? 'flex-end' : 'flex-start'
      const style = [
        `font-family:${fontStack(String(s.fontFamily))}`,
        `font-size:${pt(s.fontSize)}`,
        `font-weight:${oneOf(String(s.fontWeight), ['400', '500', '600', '700'] as const, '400')}`,
        // Arabic and Hebrew scripts have no italic; a slanted fallback looks broken.
        s.italic && !isRtl(options.locale) ? 'font-style:italic' : '',
        `color:${col(s.color, '#111111')}`,
        `line-height:${num(s.lineHeight, 1.25)}`,
        num(s.letterSpacing) ? `letter-spacing:${num(s.letterSpacing)}pt` : '',
        `text-align:${align}`,
        `justify-content:${justify}`,
      ].filter(Boolean).join(';')
      const fit = oneOf(s.fit, ['shrink', 'wrap'] as const, 'shrink')
      const text = el.content[options.locale] ?? el.content[fallback] ?? ''
      return `<div class="qd-text" data-qd-fit="${fit}" style="${style}"><div class="qd-text-in">${textHtml(text, options, fallback)}</div></div>`
    }
    case 'image': {
      const url = resolve(el.assetId)
      return url
        ? `<img class="qd-img" src="${escapeHtml(url)}" alt="" style="object-fit:${oneOf(el.fit, ['contain', 'cover'] as const, 'contain')};opacity:${Math.min(1, Math.max(0, num(el.opacity, 1)))}">`
        : placeholder(options.placeholders?.image ?? 'Image', final)
    }
    case 'logo': {
      const url = safeUrl(options.logoUrl)
      return url ? `<img class="qd-img" src="${escapeHtml(url)}" alt="" style="object-fit:${oneOf(el.fit, ['contain', 'cover'] as const, 'contain')}">` : placeholder(options.placeholders?.logo ?? 'Logo', final)
    }
    case 'signature': {
      const url = resolve(el.assetId)
      const caption = el.caption[options.locale] ?? el.caption[fallback] ?? ''
      const s = el.style
      return `<div class="qd-sig"><div class="qd-sig-img">${url ? `<img class="qd-img" src="${escapeHtml(url)}" alt="">` : placeholder(options.placeholders?.signature ?? 'Signature', final)}</div>`
        + `<div class="qd-sig-line" style="border-top-color:${col(s.color, '#374151')}"></div>`
        + `<div class="qd-sig-cap" style="font-family:${fontStack(String(s.fontFamily))};font-size:${pt(s.fontSize)};color:${col(s.color, '#374151')}">${textHtml(caption, options, fallback)}</div></div>`
    }
    case 'qr': {
      // In design mode a stand-in value keeps the code scannable-looking.
      const value = splitVariables(el.value, options.data ?? {}, options.locale, fallback).map((p) => (p.kind === 'text' ? p.text : (p.value ?? `{{${p.key}}}`))).join('')
      return `<div class="qd-qr">${qrSvg(value, col(el.color, '#111111'), col(el.background, '#ffffff'))}</div>`
    }
    case 'shape': {
      const stroke = col(el.stroke, '')
      const border = stroke ? `${mm(el.strokeWidthMm)} ${oneOf(el.borderStyle, ['solid', 'double', 'dashed'] as const, 'solid')} ${stroke}` : 'none'
      if (el.shape === 'line') return `<div class="qd-line" style="border-top:${border};height:0;width:100%;position:absolute;top:50%"></div>`
      const radius = el.shape === 'ellipse' ? '50%' : mm(el.radiusMm)
      return `<div class="qd-shape" style="border:${border};background:${col(el.fill)};border-radius:${radius}"></div>`
    }
  }
}

/** The page's own CSS: sizes, background and the element classes. */
export function pageCss(template: Template, options: Pick<RenderOptions, 'resolveAsset'> = {}): string {
  const bg = template.page.background
  const url = bg.assetId && options.resolveAsset ? safeUrl(options.resolveAsset(bg.assetId)) : null
  return `.qd-page{position:relative;overflow:hidden;width:${mm(template.page.widthMm)};height:${mm(template.page.heightMm)};background-color:${col(bg.color, '#ffffff')};${url ? `background-image:url("${url}");background-size:cover;background-position:center;` : ''}-webkit-print-color-adjust:exact;print-color-adjust:exact}
.qd-el{position:absolute}
.qd-text{width:100%;height:100%;display:flex;align-items:center;overflow:hidden}
.qd-text-in{width:100%;white-space:pre-wrap;overflow-wrap:anywhere}
.qd-var{background:rgba(223,170,91,.18);color:inherit;outline:1px dashed rgba(154,93,22,.55);outline-offset:-1px}
.qd-img{width:100%;height:100%;display:block}
.qd-placeholder{width:100%;height:100%;display:grid;place-items:center;border:1px dashed rgba(27,24,19,.3);color:rgba(27,24,19,.55);font:10pt system-ui,sans-serif;background:rgba(27,24,19,.04)}
.qd-sig{width:100%;height:100%;display:flex;flex-direction:column}
.qd-sig-img{flex:1;min-height:0}
.qd-sig-line{border-top:0.3mm solid #374151;margin:0.6mm 0}
.qd-sig-cap{text-align:center;line-height:1.2}
.qd-qr,.qd-qr svg{width:100%;height:100%;display:block}
.qd-shape{width:100%;height:100%;box-sizing:border-box}`
}

/** The page as HTML: one div with every visible element, bottom first. */
export function renderPage(template: Template, options: RenderOptions): string {
  const dir = isRtl(options.locale) ? 'rtl' : 'ltr'
  const body = template.elements
    .filter((el) => !el.hidden)
    .map((el) => `<div class="qd-el" data-qd-id="${escapeHtml(el.id)}" data-qd-type="${escapeHtml(String(el.type))}" style="${boxStyle(el, template, options.locale)}">${elementInnerHtml(el, template, options)}</div>`)
    .join('')
  return `<div class="qd-page" dir="${dir}" lang="${escapeHtml(options.locale)}">${body}</div>`
}

/**
 * A complete HTML document for a PDF engine such as headless Chrome
 * (Gotenberg, Puppeteer, Browsershot): page size set by @page, text fitted
 * before printing, nothing loaded from outside except the assets given.
 */
export function renderDocument(template: Template, options: DocumentOptions): string {
  const opts: RenderOptions = { ...options, mode: options.mode ?? 'final' }
  return `<!doctype html><html lang="${escapeHtml(options.locale)}" dir="${isRtl(options.locale) ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${escapeHtml(options.title ?? 'Document')}</title><style>
@page{size:${mm(template.page.widthMm)} ${mm(template.page.heightMm)};margin:0}
html,body{margin:0;padding:0}
${safeCss(pageCss(template, opts))}
${safeCss(options.css ?? '')}
</style></head><body>${renderPage(template, opts)}<script>(${fitTextSource})(document)</script></body></html>`
}

/**
 * Shrinks text marked "shrink" until it fits its box, down to 40% of its size.
 * Runs in the editor after each render and inside the PDF document.
 */
export function fitText(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-qd-fit="shrink"]').forEach((box) => {
    // Each render writes fresh HTML, so the inline size is still the designed one.
    const base = parseFloat(getComputedStyle(box).fontSize)
    if (!base) return
    let size = base
    const inner = box.firstElementChild as HTMLElement | null
    const overflows = () => (inner ? inner.scrollHeight > box.clientHeight + 0.5 || inner.scrollWidth > box.clientWidth + 0.5 : false)
    while (overflows() && size > base * 0.4) {
      size *= 0.95
      box.style.fontSize = `${size}px`
    }
  })
}
const fitTextSource = `function(root){root.querySelectorAll('[data-qd-fit="shrink"]').forEach(function(box){var base=parseFloat(getComputedStyle(box).fontSize);if(!base)return;var size=base,inner=box.firstElementChild;function o(){return inner?inner.scrollHeight>box.clientHeight+0.5||inner.scrollWidth>box.clientWidth+0.5:false}while(o()&&size>base*0.4){size*=0.95;box.style.fontSize=size+'px'}})}`
