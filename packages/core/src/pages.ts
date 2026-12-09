import type { Orientation, Page, PageSize } from './types'

/** Portrait width × height in millimetres. */
export const PAGE_SIZES: Record<Exclude<PageSize, 'custom'>, [number, number]> = {
  A4: [210, 297],
  A5: [148, 210],
  A6: [105, 148],
  Letter: [215.9, 279.4],
  // ID card / event pass.
  CR80: [53.98, 85.6],
}

export function pageDimensions(size: PageSize, orientation: Orientation, custom?: { widthMm: number; heightMm: number }): { widthMm: number; heightMm: number } {
  if (size === 'custom') {
    if (!custom) throw new Error('A custom page needs its width and height.')
    return { widthMm: custom.widthMm, heightMm: custom.heightMm }
  }
  const [w, h] = PAGE_SIZES[size]
  return orientation === 'landscape' ? { widthMm: h, heightMm: w } : { widthMm: w, heightMm: h }
}

export function createPage(size: PageSize = 'A4', orientation: Orientation = 'landscape'): Page {
  return {
    size,
    orientation,
    ...pageDimensions(size === 'custom' ? 'A4' : size, orientation),
    background: { color: '#ffffff', assetId: null },
    mirrorRtl: true,
  }
}

/** Points to millimetres (1pt = 1/72in). */
export const PT_TO_MM = 25.4 / 72
