import { describe, expect, it } from 'vitest'
import { QuartzEditor, createElement, createTemplate, renderDocument, renderPage, splitVariables, validateTemplate, variablesIn, type TextElement } from '../src'

function withText(en: string, ar: string) {
  const t = createTemplate()
  const el = createElement('text', t) as TextElement
  el.content = { en, ar }
  el.xMm = 10
  el.wMm = 100
  t.elements.push(el)
  return { t, el }
}

describe('variables', () => {
  it('finds keys once and splits text with values per language', () => {
    expect(variablesIn('Hi {{recipient.name}} and {{ recipient.name }} on {{issued_at}}')).toEqual(['recipient.name', 'issued_at'])
    const parts = splitVariables('Hi {{recipient.name}}!', { 'recipient.name': { en: 'Lina', ar: 'لينا' } }, 'ar')
    expect(parts).toEqual([{ kind: 'text', text: 'Hi ' }, { kind: 'variable', key: 'recipient.name', value: 'لينا' }, { kind: 'text', text: '!' }])
  })
})

describe('validateTemplate', () => {
  it('accepts a new template and rejects unknown variables, bad colours and off-page elements', () => {
    const { t, el } = withText('Hello {{recipient.name}}', 'مرحبا {{recipient.name}}')
    expect(validateTemplate(t, { variables: ['recipient.name'] }).valid).toBe(true)

    el.content.ar = '{{secret.token}}'
    el.style.color = 'red;background:url(x)'
    el.xMm = 900
    const codes = validateTemplate(t, { variables: ['recipient.name'] }).issues.map((i) => i.code)
    expect(codes).toEqual(expect.arrayContaining(['unknown_variable', 'colour', 'off_page']))
  })

  it('checks asset ids on the page and on images', () => {
    const t = createTemplate()
    t.page.background.assetId = 'a") x'
    const img = createElement('image', t)
    if (img.type === 'image') img.assetId = '../etc/passwd'
    t.elements.push(img)
    const paths = validateTemplate(t).issues.map((i) => i.path)
    expect(paths).toEqual(expect.arrayContaining(['page.background.assetId', 'elements[0].assetId']))
  })

  it('refuses things that are not templates', () => {
    expect(validateTemplate(null).valid).toBe(false)
    expect(validateTemplate({ schemaVersion: 2 }).valid).toBe(false)
  })
})

describe('render', () => {
  it('escapes text and values, and fills variables only in final mode', () => {
    const { t } = withText('<b>{{recipient.name}}</b>', 'x')
    const data = { 'recipient.name': '<script>alert(1)</script>' }
    const design = renderPage(t, { locale: 'en', data: {}, mode: 'design' })
    expect(design).toContain('&lt;b&gt;')
    expect(design).toContain('{{recipient.name}}')
    const final = renderPage(t, { locale: 'en', data, mode: 'final' })
    expect(final).not.toContain('<script>')
    expect(final).toContain('&lt;script&gt;')
    expect(final).not.toContain('{{')
  })

  it('never lets a style value break out of its attribute', () => {
    const { t, el } = withText('x', 'x')
    el.style.color = '#000" onmouseover="alert(1)'
    expect(renderPage(t, { locale: 'en' })).not.toContain('onmouseover')
  })

  it('mirrors positions for Arabic and sets the page direction', () => {
    const { t } = withText('x', 'x')
    expect(renderPage(t, { locale: 'en' })).toContain('left:10mm')
    // A4 landscape is 297 mm wide: 297 - 10 - 100 = 187.
    const ar = renderPage(t, { locale: 'ar' })
    expect(ar).toContain('left:187mm')
    expect(ar).toContain('dir="rtl"')
  })

  it('makes a printable document with the page size and only safe image URLs', () => {
    const t = createTemplate()
    const img = createElement('image', t)
    if (img.type === 'image') img.assetId = 'a1'
    t.elements.push(img)
    const doc = renderDocument(t, { locale: 'en', resolveAsset: () => 'javascript:alert(1)' })
    expect(doc).toContain('@page{size:297mm 210mm;margin:0}')
    expect(doc).not.toContain('javascript:')
    const ok = renderDocument(t, { locale: 'en', resolveAsset: () => 'https://cdn.example.com/a.png' })
    expect(ok).toContain('src="https://cdn.example.com/a.png"')
  })

  it('rejects URLs that could leave CSS url() or the style element, and strips </style> from extra CSS', () => {
    const t = createTemplate()
    t.page.background.assetId = 'bg'
    const evil = ['https://x.test/a.png");}</style><script>alert(1)</script>', 'https://x.test/a.png) , url(https://evil.test', "/a.png'", 'https://x.test/a b.png']
    for (const url of evil) {
      const doc = renderDocument(t, { locale: 'en', resolveAsset: () => url })
      expect(doc).not.toContain('background-image')
      expect(doc).not.toContain('<script>alert')
    }
    expect(renderDocument(t, { locale: 'en', resolveAsset: () => 'https://cdn.test/bg.png' })).toContain('background-image:url("https://cdn.test/bg.png")')
    for (const css of ['body{}</style><script>alert(1)</script>', 'body{}</st</styleyle><img src=x onerror=alert(1)>']) {
      const doc = renderDocument(t, { locale: 'en', css })
      expect(doc.match(/<\/style>/g)).toHaveLength(1)
      expect(doc).not.toContain('<script>alert')
      expect(doc).not.toContain('<img src=x')
    }
  })

  it('draws a QR code as an SVG path', () => {
    const t = createTemplate()
    t.elements.push(createElement('qr', t))
    expect(renderPage(t, { locale: 'en', data: { 'certificate.verify_url': 'https://x.test/v/1' }, mode: 'final' })).toMatch(/<svg[^>]+viewBox="0 0 \d+ \d+"[\s\S]*<path d="M/)
  })
})

describe('QuartzEditor', () => {
  it('undoes and redoes edits, and a gesture is one step', () => {
    const editor = new QuartzEditor(createTemplate())
    const el = editor.add('text')
    expect(editor.template.elements).toHaveLength(1)

    editor.beginGesture()
    editor.setBox(el.id, { xMm: 20 })
    editor.setBox(el.id, { xMm: 30 })
    editor.setBox(el.id, { xMm: 40.04 })
    editor.endGesture()
    expect(editor.element(el.id)?.xMm).toBe(40)

    editor.undo()
    expect(editor.element(el.id)?.xMm).not.toBe(40)
    expect(editor.element(el.id)?.xMm).not.toBe(20)
    editor.redo()
    expect(editor.element(el.id)?.xMm).toBe(40)
    editor.undo()
    editor.undo()
    expect(editor.template.elements).toHaveLength(0)
    expect(editor.canUndo).toBe(false)
  })

  it('keeps locked elements in place and emits changes', () => {
    const editor = new QuartzEditor(createTemplate())
    const seen: number[] = []
    editor.on('change', (t) => seen.push(t.elements.length))
    const el = editor.add('qr')
    editor.update(el.id, { locked: true })
    editor.setBox(el.id, { xMm: 1 })
    expect(editor.element(el.id)?.xMm).not.toBe(1)
    editor.remove(el.id)
    expect(seen).toEqual([1, 1, 0])
    expect(editor.selectedId).toBeNull()
  })

  it('adds a dropped element centred on the drop point and keeps it on the page', () => {
    const editor = new QuartzEditor(createTemplate())
    const qr = editor.add('qr', { xMm: 100, yMm: 50 }, 'center')
    expect([qr.xMm, qr.yMm]).toEqual([86, 36])
    const edge = editor.add('qr', { xMm: 296, yMm: 209 }, 'center')
    expect([edge.xMm, edge.yMm]).toEqual([269, 182])
  })

  it('switches language only to one the template has', () => {
    const editor = new QuartzEditor(createTemplate({ locales: ['en', 'ar'] }))
    editor.setLocale('fr')
    expect(editor.locale).toBe('en')
    editor.setLocale('ar')
    expect(editor.locale).toBe('ar')
  })
})

describe('italic text', () => {
  it('is italic in English and upright in Arabic', () => {
    const t = createTemplate({ kind: 'certificate' })
    const el = createElement('text', t)
    if (el.type === 'text') el.style.italic = true
    t.elements = [el]
    expect(renderPage(t, { locale: 'en', data: {} })).toContain('font-style:italic')
    expect(renderPage(t, { locale: 'ar', data: {} })).not.toContain('font-style:italic')
  })
})
