import { cloneTemplate, createElement, newId, round } from './factory'
import { pageDimensions } from './pages'
import type { DesignElement, ElementType, Locale, Page, Template, VariableDefinition } from './types'
import { CERTIFICATE_VARIABLES } from './variables'

export type PreviewMode = 'design' | 'sample'

export interface EditorEvents {
  /** The template changed (after every committed edit, undo or redo). */
  change: Template
  /** The selected element changed. */
  select: string | null
  /** The language being edited changed. */
  locale: Locale
  /** Variables vs sample-data view changed. */
  mode: PreviewMode
  /** Undo/redo availability changed. */
  history: { canUndo: boolean; canRedo: boolean }
}

type Listener<T> = (value: T) => void

export interface EditorOptions {
  locale?: Locale
  variables?: VariableDefinition[]
  /** How many steps undo keeps. */
  historyLimit?: number
}

/**
 * The editing state of one template, with no DOM: what is selected, which
 * language is edited, and every change as an undoable step. UIs (the web
 * component, a Vue or React app) read it and call its methods.
 */
export class QuartzEditor {
  private _template: Template
  private _selected: string | null = null
  private _locale: Locale
  private _mode: PreviewMode = 'design'
  private past: string[] = []
  private future: string[] = []
  private gesture: string | null = null
  private listeners = new Map<keyof EditorEvents, Set<Listener<never>>>()
  readonly variables: VariableDefinition[]
  private readonly limit: number

  constructor(template: Template, options: EditorOptions = {}) {
    this._template = cloneTemplate(template)
    this._locale = options.locale && template.locales.includes(options.locale) ? options.locale : template.defaultLocale
    this.variables = options.variables ?? CERTIFICATE_VARIABLES
    this.limit = options.historyLimit ?? 100
  }

  // ---- reading ------------------------------------------------------------
  get template(): Template {
    return this._template
  }
  get selectedId(): string | null {
    return this._selected
  }
  get selected(): DesignElement | null {
    return this._template.elements.find((e) => e.id === this._selected) ?? null
  }
  get locale(): Locale {
    return this._locale
  }
  get mode(): PreviewMode {
    return this._mode
  }
  get canUndo(): boolean {
    return this.past.length > 0
  }
  get canRedo(): boolean {
    return this.future.length > 0
  }
  element(id: string): DesignElement | null {
    return this._template.elements.find((e) => e.id === id) ?? null
  }
  /** A copy of the template, safe to store or send. */
  toJSON(): Template {
    return cloneTemplate(this._template)
  }

  // ---- events -------------------------------------------------------------
  on<K extends keyof EditorEvents>(event: K, listener: Listener<EditorEvents[K]>): () => void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set())
    this.listeners.get(event)!.add(listener as Listener<never>)
    return () => this.listeners.get(event)?.delete(listener as Listener<never>)
  }
  private emit<K extends keyof EditorEvents>(event: K, value: EditorEvents[K]): void {
    this.listeners.get(event)?.forEach((l) => (l as Listener<EditorEvents[K]>)(value))
  }

  // ---- view state ---------------------------------------------------------
  select(id: string | null): void {
    if (id !== null && !this.element(id)) id = null
    if (id === this._selected) return
    this._selected = id
    this.emit('select', id)
  }
  setLocale(locale: Locale): void {
    if (!this._template.locales.includes(locale) || locale === this._locale) return
    this._locale = locale
    this.emit('locale', locale)
  }
  setMode(mode: PreviewMode): void {
    if (mode === this._mode) return
    this._mode = mode
    this.emit('mode', mode)
  }

  // ---- edits --------------------------------------------------------------
  /** Replaces the whole template, e.g. after loading. Clears undo. */
  load(template: Template): void {
    this._template = cloneTemplate(template)
    this.past = []
    this.future = []
    if (!this._template.locales.includes(this._locale)) this._locale = this._template.defaultLocale
    if (this._selected && !this.element(this._selected)) this._selected = null
    this.emit('change', this._template)
    this.emitHistory()
  }

  /**
   * Starts a gesture (a drag, a resize, typing in a field): its changes
   * become one undo step when it ends.
   */
  beginGesture(): void {
    if (this.gesture === null) this.gesture = JSON.stringify(this._template)
  }
  endGesture(): void {
    if (this.gesture === null) return
    const before = this.gesture
    this.gesture = null
    if (before !== JSON.stringify(this._template)) this.pushPast(before)
  }

  private commit(mutate: (t: Template) => void): void {
    const before = JSON.stringify(this._template)
    mutate(this._template)
    if (this.gesture === null) this.pushPast(before)
    this.emit('change', this._template)
  }
  private pushPast(snapshot: string): void {
    this.past.push(snapshot)
    if (this.past.length > this.limit) this.past.shift()
    this.future = []
    this.emitHistory()
  }
  private emitHistory(): void {
    this.emit('history', { canUndo: this.canUndo, canRedo: this.canRedo })
  }

  undo(): void {
    const prev = this.past.pop()
    if (prev === undefined) return
    this.future.push(JSON.stringify(this._template))
    this.restore(prev)
  }
  redo(): void {
    const next = this.future.pop()
    if (next === undefined) return
    this.past.push(JSON.stringify(this._template))
    this.restore(next)
  }
  private restore(snapshot: string): void {
    this._template = JSON.parse(snapshot) as Template
    if (this._selected && !this.element(this._selected)) this.select(null)
    this.emit('change', this._template)
    this.emitHistory()
  }

  /**
   * Adds an element. `at` is its top-left corner, or its centre with
   * anchor 'center' (a drop point); it is kept inside the page.
   */
  add(type: ElementType, at?: { xMm: number; yMm: number }, anchor: 'start' | 'center' = 'start'): DesignElement {
    const el = createElement(type, this._template)
    if (at) {
      const { widthMm, heightMm } = this._template.page
      const x = anchor === 'center' ? at.xMm - el.wMm / 2 : at.xMm
      const y = anchor === 'center' ? at.yMm - el.hMm / 2 : at.yMm
      el.xMm = round(Math.min(Math.max(0, x), Math.max(0, widthMm - el.wMm)))
      el.yMm = round(Math.min(Math.max(0, y), Math.max(0, heightMm - el.hMm)))
    }
    this.commit((t) => t.elements.push(el))
    this.select(el.id)
    return el
  }

  /** Changes some fields of an element. Locked elements only change by unlocking. */
  update(id: string, patch: Partial<DesignElement>): void {
    const el = this.element(id)
    if (!el) return
    const keys = Object.keys(patch)
    if (el.locked && keys.some((k) => !['locked', 'hidden', 'name'].includes(k))) return
    this.commit(() => Object.assign(el, patch))
  }

  /** Changes a nested part of an element, e.g. its text in one language. */
  edit(id: string, mutate: (el: DesignElement) => void): void {
    const el = this.element(id)
    if (!el || el.locked) return
    this.commit(() => mutate(el))
  }

  /** Moves and resizes in millimetres; rounded to 0.1 mm. */
  setBox(id: string, box: Partial<Pick<DesignElement, 'xMm' | 'yMm' | 'wMm' | 'hMm' | 'rotation'>>): void {
    const rounded = Object.fromEntries(Object.entries(box).map(([k, v]) => [k, k === 'rotation' ? round(v as number, 0.5) : round(v as number)]))
    this.update(id, rounded)
  }

  remove(id: string): void {
    if (!this.element(id)) return
    this.commit((t) => (t.elements = t.elements.filter((e) => e.id !== id)))
    if (this._selected === id) this.select(null)
  }

  duplicate(id: string): DesignElement | null {
    const el = this.element(id)
    if (!el) return null
    const copy = { ...(JSON.parse(JSON.stringify(el)) as DesignElement), id: newId(el.type), name: `${el.name} copy`, xMm: round(el.xMm + 4), yMm: round(el.yMm + 4), locked: false }
    this.commit((t) => t.elements.splice(t.elements.indexOf(el) + 1, 0, copy))
    this.select(copy.id)
    return copy
  }

  /** Up draws on top of more elements; down goes behind. */
  reorder(id: string, to: 'up' | 'down' | 'top' | 'bottom'): void {
    const list = this._template.elements
    const i = list.findIndex((e) => e.id === id)
    if (i < 0) return
    const j = to === 'up' ? Math.min(list.length - 1, i + 1) : to === 'down' ? Math.max(0, i - 1) : to === 'top' ? list.length - 1 : 0
    if (i === j) return
    this.commit((t) => {
      const [el] = t.elements.splice(i, 1)
      t.elements.splice(j, 0, el!)
    })
  }

  /** Nudges the selected element by the arrow keys. */
  nudge(dxMm: number, dyMm: number): void {
    const el = this.selected
    if (!el || el.locked) return
    this.setBox(el.id, { xMm: el.xMm + dxMm, yMm: el.yMm + dyMm })
  }

  setPage(patch: Partial<Page>): void {
    this.commit((t) => {
      Object.assign(t.page, patch)
      if (patch.size || patch.orientation) {
        if (t.page.size !== 'custom') Object.assign(t.page, pageDimensions(t.page.size, t.page.orientation))
      }
    })
  }
}
