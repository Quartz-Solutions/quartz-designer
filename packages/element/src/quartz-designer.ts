import {
  CERTIFICATE_VARIABLES,
  DRAG_TYPE,
  PAGE_SIZES,
  QuartzCanvas,
  QuartzEditor,
  createTemplate,
  isRtl,
  type DesignElement,
  type ElementType,
  type PageSize,
  type Template,
  type VariableData,
  type VariableDefinition,
} from '@quartz-solutions/designer-core'
import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { icons } from './icons'
import { LABELS, type Labels } from './labels'
import { styles } from './styles'

export type UploadAsset = (file: File, purpose: 'image' | 'signature' | 'background') => Promise<{ id: string; url: string }>

const ADDABLE: ElementType[] = ['text', 'image', 'logo', 'signature', 'qr', 'shape']
const DEFAULT_FONTS = ['Cairo', 'Noto Naskh Arabic', 'Inter', 'Amiri', 'Tajawal']

/**
 * <quartz-designer>: the full drag-and-drop editor as a standard web
 * component. Works in any framework or plain HTML.
 *
 * Properties: template, locale, uiLocale, variables, sample, assets, logoUrl,
 * uploadAsset, fonts, labels. Events: qd-change (detail: Template),
 * qd-select (detail: element id | null), qd-locale (detail: locale).
 */
export class QuartzDesignerElement extends LitElement {
  static override styles = styles
  static override properties = {
    template: { attribute: false },
    locale: { type: String },
    uiLocale: { type: String, attribute: 'ui-locale' },
    variables: { attribute: false },
    sample: { attribute: false },
    assets: { attribute: false },
    logoUrl: { type: String, attribute: 'logo-url' },
    uploadAsset: { attribute: false },
    fonts: { attribute: false },
    labels: { attribute: false },
    busy: { state: true },
    error: { state: true },
  }

  template: Template = createTemplate()
  locale = ''
  uiLocale: 'en' | 'ar' | string = 'en'
  variables: VariableDefinition[] = CERTIFICATE_VARIABLES
  sample: VariableData | null = null
  assets: Record<string, string> = {}
  logoUrl: string | null = null
  uploadAsset: UploadAsset | null = null
  fonts: string[] = DEFAULT_FONTS
  labels: Partial<Labels> = {}
  busy = false
  error = ''

  private editor!: QuartzEditor
  private canvas: QuartzCanvas | null = null
  private lastEmitted = ''
  private off: Array<() => void> = []

  /** The editing engine, for hosts that want undo, selection or their own panels. */
  get engine(): QuartzEditor {
    return this.editor
  }

  /** A copy of the current template. */
  getTemplate(): Template {
    return this.editor.toJSON()
  }

  private get t(): Labels {
    const base = LABELS[(this.uiLocale as 'en' | 'ar')] ?? LABELS.en
    return { ...base, ...this.labels }
  }

  override connectedCallback(): void {
    super.connectedCallback()
    if (!this.editor) this.createEditor()
  }

  private createEditor(): void {
    this.editor = new QuartzEditor(this.template, { locale: this.locale || undefined, variables: this.variables })
    this.lastEmitted = JSON.stringify(this.editor.template)
    this.off.forEach((f) => f())
    this.off = [
      this.editor.on('change', (t) => {
        this.lastEmitted = JSON.stringify(t)
        this.dispatchEvent(new CustomEvent('qd-change', { detail: this.editor.toJSON(), bubbles: true, composed: true }))
        this.requestUpdate()
      }),
      this.editor.on('select', (id) => {
        this.dispatchEvent(new CustomEvent('qd-select', { detail: id, bubbles: true, composed: true }))
        this.requestUpdate()
      }),
      this.editor.on('locale', (l) => {
        this.dispatchEvent(new CustomEvent('qd-locale', { detail: l, bubbles: true, composed: true }))
        this.requestUpdate()
      }),
      this.editor.on('mode', () => this.requestUpdate()),
      this.editor.on('history', () => this.requestUpdate()),
    ]
  }

  override willUpdate(changed: PropertyValues<this>): void {
    // A template handed back by the host (v-model echo) does not reset undo.
    if (changed.has('template') && this.editor && JSON.stringify(this.template) !== this.lastEmitted) {
      this.editor.load(this.template)
    }
    if (changed.has('locale') && this.locale && this.editor) this.editor.setLocale(this.locale)
    if (changed.has('variables') && this.editor) (this.editor as unknown as { variables: VariableDefinition[] }).variables = this.variables
  }

  override updated(changed: PropertyValues<this>): void {
    if (this.canvas && (changed.has('assets') || changed.has('logoUrl') || changed.has('sample') || changed.has('uiLocale'))) {
      this.canvas.setOptions(this.canvasOptions())
    }
  }

  override firstUpdated(): void {
    const host = this.renderRoot.querySelector<HTMLElement>('.canvas')!
    this.canvas = new QuartzCanvas(host, this.editor, this.canvasOptions())
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.canvas?.destroy()
    this.canvas = null
    this.off.forEach((f) => f())
    this.off = []
    // Re-attached later (moved in the DOM): build again.
    this.editor = undefined as unknown as QuartzEditor
  }

  private canvasOptions() {
    return {
      resolveAsset: (id: string) => this.assets[id] ?? null,
      logoUrl: this.logoUrl,
      sample: this.sample ?? undefined,
      placeholders: { image: this.t.placeholderImage, logo: this.t.placeholderLogo, signature: this.t.placeholderSignature },
    }
  }

  // ---- rendering ----------------------------------------------------------
  override render(): TemplateResult {
    if (!this.editor) return html``
    const t = this.t
    const dir = isRtl(this.uiLocale) ? 'rtl' : 'ltr'
    return html`<div class="root" dir=${dir}>
      ${this.renderToolbar(t)}
      <div class="body">
        <aside class="panel layers-panel">${this.renderLayers(t)}</aside>
        <div class="canvas" part="canvas"></div>
        <aside class="panel props-panel">${this.editor.selected ? this.renderProps(this.editor.selected, t) : this.renderPage(t)}</aside>
      </div>
      ${this.error ? html`<div class="toast" role="alert" @click=${() => (this.error = '')}>${this.error}</div>` : nothing}
    </div>`
  }

  private renderToolbar(t: Labels): TemplateResult {
    const e = this.editor
    return html`<div class="toolbar" part="toolbar">
      <div class="group" role="group" aria-label=${t.add}>
        ${ADDABLE.map((type) => html`<button class="btn" draggable="true" title=${`${t[type]} — ${t.dragHint}`}
          @click=${() => e.add(type)}
          @dragstart=${(ev: DragEvent) => {
            ev.dataTransfer?.setData(DRAG_TYPE, type)
            ev.dataTransfer?.setData('text/plain', t[type])
            if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'copy'
          }}>${icons[type]}<span class="lbl">${t[type]}</span></button>`)}
      </div>
      <span class="grow"></span>
      ${e.template.locales.length > 1
        ? html`<div class="seg" role="radiogroup" aria-label=${t.language}>
            ${e.template.locales.map((l) => html`<button role="radio" aria-checked=${e.locale === l} class=${e.locale === l ? 'on' : ''} @click=${() => e.setLocale(l)}>${t.langNames[l] ?? l.toUpperCase()}</button>`)}
          </div>`
        : nothing}
      <div class="seg" role="radiogroup">
        <button role="radio" aria-checked=${e.mode === 'design'} class=${e.mode === 'design' ? 'on' : ''} @click=${() => e.setMode('design')}>${t.variables}</button>
        <button role="radio" aria-checked=${e.mode === 'sample'} class=${e.mode === 'sample' ? 'on' : ''} @click=${() => e.setMode('sample')}>${t.sample}</button>
      </div>
      <button class="icon" ?disabled=${!e.canUndo} @click=${() => e.undo()} title=${t.undo} aria-label=${t.undo}>${icons.undo}</button>
      <button class="icon" ?disabled=${!e.canRedo} @click=${() => e.redo()} title=${t.redo} aria-label=${t.redo}>${icons.redo}</button>
    </div>`
  }

  private renderLayers(t: Labels): TemplateResult {
    const e = this.editor
    const list = [...e.template.elements].reverse()
    return html`<div class="ph">${t.layers}</div>
      ${list.length === 0 ? html`<p class="muted">${t.noLayers}</p>` : nothing}
      <ul class="layers">
        ${list.map((el) => html`<li class=${el.id === e.selectedId ? 'on' : ''}>
          <button class="layer" @click=${() => e.select(el.id)}>${icons[el.type]}<span class="nm">${el.name}</span></button>
          <button class="icon sm" title=${el.hidden ? t.show : t.hide} aria-label=${el.hidden ? t.show : t.hide} @click=${() => e.update(el.id, { hidden: !el.hidden })}>${el.hidden ? icons.eyeOff : icons.eye}</button>
          <button class="icon sm" title=${el.locked ? t.unlock : t.lock} aria-label=${el.locked ? t.unlock : t.lock} @click=${() => e.update(el.id, { locked: !el.locked })}>${el.locked ? icons.lock : icons.unlock}</button>
        </li>`)}
      </ul>
      <button class="btn block" @click=${() => e.select(null)}>${t.page}</button>`
  }

  // ---- fields -------------------------------------------------------------
  private num(label: string, value: number, set: (v: number) => void, step = 0.5, min?: number, max?: number): TemplateResult {
    return html`<label class="field"><span>${label}</span><input type="number" .value=${String(value)} step=${step} min=${min ?? nothing} max=${max ?? nothing}
      @change=${(ev: Event) => {
        const v = parseFloat((ev.target as HTMLInputElement).value)
        if (Number.isFinite(v)) set(v)
      }}></label>`
  }

  private colour(label: string, value: string | null, set: (v: string | null) => void, allowNone = false): TemplateResult {
    return html`<label class="field"><span>${label}</span><span class="colour">
      <input type="color" .value=${value ?? '#ffffff'} @input=${(ev: Event) => this.live(() => set((ev.target as HTMLInputElement).value))} @change=${() => this.editor.endGesture()}>
      <input type="text" .value=${value ?? ''} maxlength="9" placeholder="#000000" @change=${(ev: Event) => {
        const v = (ev.target as HTMLInputElement).value.trim()
        if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) set(v)
        else if (allowNone && v === '') set(null)
      }}>
    </span></label>`
  }

  private select<T extends string | number>(label: string, value: T, options: Array<[T, string]>, set: (v: T) => void): TemplateResult {
    return html`<label class="field"><span>${label}</span><select @change=${(ev: Event) => {
      const raw = (ev.target as HTMLSelectElement).value
      const found = options.find(([v]) => String(v) === raw)
      if (found) set(found[0])
    }}>${options.map(([v, l]) => html`<option value=${String(v)} ?selected=${v === value}>${l}</option>`)}</select></label>`
  }

  /** Several quick edits (typing, dragging a colour) become one undo step. */
  private live(apply: () => void): void {
    this.editor.beginGesture()
    apply()
  }

  private variableChips(t: Labels, insert: (key: string) => void): TemplateResult {
    return html`<div class="field"><span>${t.insertVariable}</span><div class="chips">
      ${this.variables.map((v) => html`<button class="chip" title=${`{{${v.key}}}`} @click=${() => insert(v.key)}>${v.label[this.uiLocale] ?? v.label.en ?? v.key}</button>`)}
    </div></div>`
  }

  private async upload(purpose: 'image' | 'signature' | 'background', done: (id: string) => void): Promise<void> {
    if (!this.uploadAsset) {
      this.error = this.t.noUpload
      return
    }
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/png,image/jpeg,image/webp'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      this.busy = true
      try {
        const asset = await this.uploadAsset!(file, purpose)
        this.assets = { ...this.assets, [asset.id]: asset.url }
        done(asset.id)
      } catch {
        this.error = this.t.uploadFailed
      } finally {
        this.busy = false
      }
    }
    input.click()
  }

  private renderPage(t: Labels): TemplateResult {
    const e = this.editor
    const page = e.template.page
    const sizes = [...Object.keys(PAGE_SIZES), 'custom'] as PageSize[]
    return html`<div class="ph">${t.page}</div>
      ${this.select(t.size, page.size, sizes.map((s) => [s, s === 'custom' ? t.custom : s] as [PageSize, string]), (size) => e.setPage({ size }))}
      ${this.select(t.orientation, page.orientation, [['portrait', t.portrait], ['landscape', t.landscape]], (orientation) => e.setPage({ orientation }))}
      ${page.size === 'custom'
        ? html`<div class="row2">${this.num(t.widthMm, page.widthMm, (widthMm) => e.setPage({ widthMm }), 1, 20, 1200)}${this.num(t.heightMm, page.heightMm, (heightMm) => e.setPage({ heightMm }), 1, 20, 1200)}</div>`
        : nothing}
      ${this.colour(t.background, page.background.color, (color) => e.setPage({ background: { ...page.background, color: color ?? '#ffffff' } }))}
      <div class="field"><span>${t.backgroundImage}</span><div class="row-btns">
        <button class="btn" ?disabled=${this.busy} @click=${() => this.upload('background', (assetId) => e.setPage({ background: { ...page.background, assetId } }))}>${icons.upload}${this.busy ? t.uploading : page.background.assetId ? t.replace : t.upload}</button>
        ${page.background.assetId ? html`<button class="btn danger" @click=${() => e.setPage({ background: { ...page.background, assetId: null } })}>${t.remove}</button>` : nothing}
      </div></div>
      <label class="check"><input type="checkbox" .checked=${page.mirrorRtl} @change=${(ev: Event) => e.setPage({ mirrorRtl: (ev.target as HTMLInputElement).checked })}>${t.mirrorRtl}</label>`
  }

  private renderProps(el: DesignElement, t: Labels): TemplateResult {
    const e = this.editor
    const id = el.id
    const loc = e.locale
    const dir = isRtl(loc) ? 'rtl' : 'ltr'
    let specific: TemplateResult | typeof nothing = nothing

    if (el.type === 'text') {
      const s = el.style
      const setStyle = (patch: Partial<typeof s>) => e.edit(id, (x) => Object.assign((x as typeof el).style, patch))
      let area: HTMLTextAreaElement | null = null
      specific = html`
        <label class="field"><span>${t.content} · ${t.langNames[loc] ?? loc}</span>
          <textarea rows="3" dir=${dir} .value=${el.content[loc] ?? ''} ${ref((n) => (area = (n as HTMLTextAreaElement | undefined) ?? null))}
            @focus=${() => e.beginGesture()} @blur=${() => e.endGesture()}
            @input=${(ev: Event) => e.edit(id, (x) => ((x as typeof el).content[loc] = (ev.target as HTMLTextAreaElement).value))}></textarea></label>
        ${this.variableChips(t, (key) => {
          const cur = el.content[loc] ?? ''
          const at = area?.selectionStart ?? cur.length
          e.edit(id, (x) => ((x as typeof el).content[loc] = `${cur.slice(0, at)}{{${key}}}${cur.slice(at)}`))
        })}
        ${this.select(t.font, s.fontFamily, (this.fonts.includes(s.fontFamily) ? this.fonts : [s.fontFamily, ...this.fonts]).map((f) => [f, f] as [string, string]), (fontFamily) => setStyle({ fontFamily }))}
        <div class="row2">
          ${this.num(t.fontSize, s.fontSize, (fontSize) => setStyle({ fontSize }), 1, 4, 200)}
          ${this.select(t.weight, s.fontWeight, [[400, t.regular], [500, t.medium], [600, t.semibold], [700, t.bold]], (fontWeight) => setStyle({ fontWeight }))}
        </div>
        ${this.colour(t.color, s.color, (color) => setStyle({ color: color ?? '#111111' }))}
        <div class="field"><span>${t.align}</span><div class="seg">
          ${(['start', 'center', 'end'] as const).map((a) => html`<button class=${s.align === a ? 'on' : ''} title=${t[a]} aria-label=${t[a]} @click=${() => setStyle({ align: a })}>${a === 'start' ? icons.alignStart : a === 'center' ? icons.alignCenter : icons.alignEnd}</button>`)}
          <button class=${s.italic ? 'on' : ''} @click=${() => setStyle({ italic: !s.italic })} title=${t.italic}><i>I</i></button>
        </div></div>
        <div class="row2">
          ${this.num(t.lineHeight, s.lineHeight, (lineHeight) => setStyle({ lineHeight }), 0.05, 0.8, 3)}
          ${this.num(t.letterSpacing, s.letterSpacing, (letterSpacing) => setStyle({ letterSpacing }), 0.1, -2, 20)}
        </div>
        ${this.select(t.fit, s.fit, [['shrink', t.shrink], ['wrap', t.wrap]], (fit) => setStyle({ fit }))}`
    } else if (el.type === 'image') {
      specific = html`
        <div class="row-btns"><button class="btn" ?disabled=${this.busy} @click=${() => this.upload('image', (assetId) => e.edit(id, (x) => ((x as typeof el).assetId = assetId)))}>${icons.upload}${this.busy ? t.uploading : el.assetId ? t.replace : t.upload}</button></div>
        ${this.select(t.fitMode, el.fit, [['contain', t.contain], ['cover', t.cover]], (fit) => e.edit(id, (x) => ((x as typeof el).fit = fit)))}
        ${this.num(t.opacity, el.opacity, (opacity) => e.edit(id, (x) => ((x as typeof el).opacity = Math.min(1, Math.max(0, opacity)))), 0.05, 0, 1)}`
    } else if (el.type === 'logo') {
      specific = html`<p class="hint">${t.logoHint}</p>${this.select(t.fitMode, el.fit, [['contain', t.contain], ['cover', t.cover]], (fit) => e.edit(id, (x) => ((x as typeof el).fit = fit)))}`
    } else if (el.type === 'signature') {
      specific = html`
        <div class="row-btns"><button class="btn" ?disabled=${this.busy} @click=${() => this.upload('signature', (assetId) => e.edit(id, (x) => ((x as typeof el).assetId = assetId)))}>${icons.upload}${this.busy ? t.uploading : el.assetId ? t.replace : t.upload}</button></div>
        <label class="field"><span>${t.caption} · ${t.langNames[loc] ?? loc}</span>
          <input type="text" dir=${dir} .value=${el.caption[loc] ?? ''} @focus=${() => e.beginGesture()} @blur=${() => e.endGesture()}
            @input=${(ev: Event) => e.edit(id, (x) => ((x as typeof el).caption[loc] = (ev.target as HTMLInputElement).value))}></label>
        <div class="row2">
          ${this.num(t.fontSize, el.style.fontSize, (fontSize) => e.edit(id, (x) => ((x as typeof el).style.fontSize = fontSize)), 0.5, 4, 72)}
          ${this.colour(t.color, el.style.color, (color) => e.edit(id, (x) => ((x as typeof el).style.color = color ?? '#374151')))}
        </div>`
    } else if (el.type === 'qr') {
      specific = html`
        <label class="field"><span>${t.qrValue}</span><input type="text" dir="ltr" .value=${el.value} @focus=${() => e.beginGesture()} @blur=${() => e.endGesture()}
          @input=${(ev: Event) => e.edit(id, (x) => ((x as typeof el).value = (ev.target as HTMLInputElement).value))}></label>
        ${this.variableChips(t, (key) => e.edit(id, (x) => ((x as typeof el).value = `{{${key}}}`)))}
        <div class="row2">
          ${this.colour(t.color, el.color, (color) => e.edit(id, (x) => ((x as typeof el).color = color ?? '#111111')))}
          ${this.colour(t.qrBackground, el.background, (bg) => e.edit(id, (x) => ((x as typeof el).background = bg ?? '#ffffff')))}
        </div>
        <p class="hint">${t.qrHint}</p>`
    } else if (el.type === 'shape') {
      specific = html`
        ${this.select(t.shapeKind, el.shape, [['rect', t.rect], ['line', t.line], ['ellipse', t.ellipse]], (shape) => e.edit(id, (x) => {
          const s = x as typeof el
          s.shape = shape
          if (shape !== 'line' && s.hMm < 2) s.hMm = 20
        }))}
        ${this.colour(t.stroke, el.stroke, (stroke) => e.edit(id, (x) => ((x as typeof el).stroke = stroke)), true)}
        <div class="row2">
          ${this.num(t.strokeWidth, el.strokeWidthMm, (w) => e.edit(id, (x) => ((x as typeof el).strokeWidthMm = Math.max(0, w))), 0.1, 0, 20)}
          ${this.select(t.borderStyle, el.borderStyle, [['solid', t.solid], ['double', t.double], ['dashed', t.dashed]], (b) => e.edit(id, (x) => ((x as typeof el).borderStyle = b)))}
        </div>
        ${el.shape !== 'line'
          ? html`${this.colour(t.fill, el.fill, (fill) => e.edit(id, (x) => ((x as typeof el).fill = fill)), true)}
            ${el.shape === 'rect' ? this.num(t.radius, el.radiusMm, (r) => e.edit(id, (x) => ((x as typeof el).radiusMm = Math.max(0, r))), 0.5, 0, 100) : nothing}`
          : nothing}`
    }

    return html`<div class="ph">${t[el.type]}</div>
      <label class="field"><span>${t.name}</span><input type="text" .value=${el.name} maxlength="60" @change=${(ev: Event) => e.update(id, { name: (ev.target as HTMLInputElement).value || t[el.type] })}></label>
      ${specific}
      <div class="sep"></div>
      <div class="row2">${this.num(t.x, el.xMm, (xMm) => e.setBox(id, { xMm }))}${this.num(t.y, el.yMm, (yMm) => e.setBox(id, { yMm }))}</div>
      <div class="row2">${this.num(t.w, el.wMm, (wMm) => e.setBox(id, { wMm: Math.max(1, wMm) }))}${el.type === 'shape' && el.shape === 'line' ? nothing : this.num(t.h, el.hMm, (hMm) => e.setBox(id, { hMm: Math.max(1, hMm) }))}</div>
      ${el.type !== 'qr' ? this.num(t.rotation, el.rotation, (rotation) => e.setBox(id, { rotation }), 1, -180, 180) : nothing}
      <div class="row-btns">
        <button class="icon" title=${t.front} aria-label=${t.front} @click=${() => e.reorder(id, 'up')}>${icons.up}</button>
        <button class="icon" title=${t.back} aria-label=${t.back} @click=${() => e.reorder(id, 'down')}>${icons.down}</button>
        <button class="icon" title=${el.locked ? t.unlock : t.lock} aria-label=${el.locked ? t.unlock : t.lock} @click=${() => e.update(id, { locked: !el.locked })}>${el.locked ? icons.lock : icons.unlock}</button>
        <button class="icon" title=${t.duplicate} aria-label=${t.duplicate} @click=${() => e.duplicate(id)}>${icons.copy}</button>
        <span class="grow"></span>
        <button class="icon danger" title=${t.delete} aria-label=${t.delete} @click=${() => e.remove(id)}>${icons.trash}</button>
      </div>`
  }
}

export function defineQuartzDesigner(tag = 'quartz-designer'): void {
  if (!customElements.get(tag)) customElements.define(tag, QuartzDesignerElement)
}

declare global {
  interface HTMLElementTagNameMap {
    'quartz-designer': QuartzDesignerElement
  }
}
