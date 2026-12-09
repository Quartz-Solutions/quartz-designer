import Moveable from 'moveable'
import type { QuartzEditor } from './editor'
import { displayX, fitText, isRtl, pageCss, renderPage } from './render'
import type { AssetResolver, DesignElement, VariableData } from './types'
import { sampleData } from './variables'

/** CSS pixels per millimetre (96 dpi). */
export const PX_PER_MM = 96 / 25.4

export interface CanvasOptions {
  resolveAsset?: AssetResolver
  logoUrl?: string | null
  /** Values for the sample preview; defaults to the variables' samples. */
  sample?: VariableData
  /** 'fit' scales the page to the container width; a number is a fixed zoom. */
  zoom?: 'fit' | number
  placeholders?: { image?: string; logo?: string; signature?: string }
  /** Space around the page, in pixels. */
  padding?: number
}

const STYLE = `.qd-stage{position:relative;width:100%;height:100%;overflow:auto;outline:none}
.qd-sheet{position:relative;margin:0 auto}
.qd-scaler{position:absolute;left:0;top:0;transform-origin:0 0;box-shadow:0 6px 24px rgba(0,0,0,.14)}
.qd-stage .qd-el{cursor:move}
.qd-stage .qd-el[data-qd-locked]{cursor:default}
.qd-stage .qd-el.qd-selected{outline:1px solid transparent}
.qd-stage .qd-el:not(.qd-selected):hover{outline:1px dashed rgba(59,130,246,.7)}`

/**
 * Draws the editor's page into a container and lets people select, drag,
 * resize and rotate elements with Moveable. Framework-free: the web component,
 * a Vue or React app, or plain HTML all mount it the same way.
 */
export class QuartzCanvas {
  readonly stage: HTMLDivElement
  private sheet: HTMLDivElement
  private scaler: HTMLDivElement
  private pageStyle: HTMLStyleElement
  private moveable: Moveable
  private zoomValue = 1
  private resize: ResizeObserver | null = null
  private off: Array<() => void> = []
  private start: { x: number; y: number; w: number; h: number } | null = null

  constructor(private container: HTMLElement, private editor: QuartzEditor, private options: CanvasOptions = {}) {
    const doc = container.ownerDocument
    const style = doc.createElement('style')
    style.textContent = STYLE
    this.pageStyle = doc.createElement('style')
    this.stage = doc.createElement('div')
    this.stage.className = 'qd-stage'
    this.stage.tabIndex = 0
    this.sheet = doc.createElement('div')
    this.sheet.className = 'qd-sheet'
    this.scaler = doc.createElement('div')
    this.scaler.className = 'qd-scaler'
    this.sheet.append(this.scaler)
    this.stage.append(this.sheet)
    container.append(style, this.pageStyle, this.stage)

    this.moveable = new Moveable(this.stage, {
      draggable: true,
      resizable: true,
      rotatable: true,
      snappable: true,
      snapDirections: { top: true, left: true, bottom: true, right: true, center: true, middle: true },
      elementSnapDirections: { top: true, left: true, bottom: true, right: true, center: true, middle: true },
      snapThreshold: 6,
      isDisplaySnapDigit: false,
      origin: false,
      throttleRotate: 1,
      renderDirections: ['nw', 'n', 'ne', 'w', 'e', 'sw', 's', 'se'],
    })
    this.bindMoveable()
    this.bindPointer()

    this.off.push(
      editor.on('change', () => this.render()),
      editor.on('select', () => this.updateTarget()),
      editor.on('locale', () => this.render()),
      editor.on('mode', () => this.render()),
    )
    if (typeof ResizeObserver !== 'undefined') {
      this.resize = new ResizeObserver(() => this.layout())
      this.resize.observe(this.container)
    }
    this.render()
  }

  get zoom(): number {
    return this.zoomValue
  }

  setOptions(options: Partial<CanvasOptions>): void {
    Object.assign(this.options, options)
    this.render()
  }

  /** Redraws the page from the editor's template. */
  render(): void {
    const { template, locale } = this.editor
    const data = this.editor.mode === 'sample' ? (this.options.sample ?? sampleData(this.editor.variables)) : {}
    this.pageStyle.textContent = pageCss(template, { resolveAsset: this.options.resolveAsset })
    this.scaler.innerHTML = renderPage(template, {
      locale,
      data,
      mode: 'design',
      resolveAsset: this.options.resolveAsset,
      logoUrl: this.options.logoUrl,
      placeholders: this.options.placeholders,
    })
    this.scaler.querySelectorAll<HTMLElement>('.qd-el').forEach((node) => {
      const el = this.editor.element(node.dataset.qdId ?? '')
      if (el?.locked) node.dataset.qdLocked = ''
    })
    fitText(this.scaler)
    this.layout()
  }

  /** Scales the page to the container (zoom 'fit') and refreshes handles. */
  layout(): void {
    const { widthMm, heightMm } = this.editor.template.page
    const w = widthMm * PX_PER_MM
    const h = heightMm * PX_PER_MM
    const pad = this.options.padding ?? 24
    const zoom = this.options.zoom ?? 'fit'
    const available = Math.max(100, this.container.clientWidth - pad * 2)
    this.zoomValue = zoom === 'fit' ? Math.min(2, available / w) || 1 : zoom
    this.scaler.style.transform = `scale(${this.zoomValue})`
    this.sheet.style.width = `${w * this.zoomValue}px`
    this.sheet.style.height = `${h * this.zoomValue}px`
    this.sheet.style.margin = `${pad}px auto`
    this.updateTarget()
  }

  private nodeOf(id: string | null): HTMLElement | null {
    if (!id) return null
    for (const node of this.scaler.querySelectorAll<HTMLElement>('.qd-el')) if (node.dataset.qdId === id) return node
    return null
  }

  private updateTarget(): void {
    const el = this.editor.selected
    const node = this.nodeOf(el?.id ?? null)
    this.scaler.querySelectorAll('.qd-selected').forEach((n) => n.classList.remove('qd-selected'))
    node?.classList.add('qd-selected')
    const editable = !!node && !!el && !el.locked
    this.moveable.target = editable ? node : null
    this.moveable.keepRatio = el?.type === 'qr'
    this.moveable.rotatable = el?.type !== 'qr'
    const page = this.scaler.querySelector<HTMLElement>('.qd-page')
    this.moveable.elementGuidelines = [
      ...(page ? [page] : []),
      ...Array.from(this.scaler.querySelectorAll<HTMLElement>('.qd-el')).filter((n) => n !== node),
    ]
    this.moveable.updateRect()
  }

  // ---- gestures -----------------------------------------------------------
  private mirrored(): boolean {
    return this.editor.template.page.mirrorRtl && isRtl(this.editor.locale)
  }

  /** From the box as drawn (left/top in page px) back to the stored millimetres. */
  private commitBox(el: DesignElement, leftPx: number, topPx: number, wPx: number, hPx: number): void {
    const wMm = wPx / PX_PER_MM
    const hMm = el.type === 'shape' && el.shape === 'line' ? el.hMm : hPx / PX_PER_MM
    const left = leftPx / PX_PER_MM
    const xMm = this.mirrored() ? this.editor.template.page.widthMm - left - wMm : left
    this.editor.setBox(el.id, { xMm, yMm: topPx / PX_PER_MM, wMm, hMm })
  }

  private bindMoveable(): void {
    const m = this.moveable
    const begin = () => {
      const el = this.editor.selected
      if (!el) return
      this.start = { x: displayX(el, this.editor.template, this.editor.locale) * PX_PER_MM, y: el.yMm * PX_PER_MM, w: el.wMm * PX_PER_MM, h: Math.max(el.hMm, 0.1) * PX_PER_MM }
      this.editor.beginGesture()
    }
    const finish = () => {
      this.start = null
      this.editor.endGesture()
    }

    m.on('dragStart', begin)
    m.on('drag', (e) => {
      ;(e.target as HTMLElement).style.transform = e.transform
    })
    m.on('dragEnd', (e) => {
      const el = this.editor.selected
      const last = e.lastEvent as { beforeTranslate?: number[] } | undefined
      if (el && this.start && last?.beforeTranslate) {
        const [tx = 0, ty = 0] = last.beforeTranslate
        this.commitBox(el, this.start.x + tx, this.start.y + ty, this.start.w, this.start.h)
      } else this.render()
      finish()
    })

    m.on('resizeStart', (e) => {
      begin()
      e.setOrigin(['%', '%'])
    })
    m.on('resize', (e) => {
      const t = e.target as HTMLElement
      t.style.width = `${e.width}px`
      t.style.height = `${e.height}px`
      t.style.transform = e.drag.transform
    })
    m.on('resizeEnd', (e) => {
      const el = this.editor.selected
      const last = e.lastEvent as { width: number; height: number; drag: { beforeTranslate: number[] } } | undefined
      if (el && this.start && last) {
        const [tx = 0, ty = 0] = last.drag.beforeTranslate
        this.commitBox(el, this.start.x + tx, this.start.y + ty, last.width, last.height)
      } else this.render()
      finish()
    })

    m.on('rotateStart', begin)
    m.on('rotate', (e) => {
      ;(e.target as HTMLElement).style.transform = e.drag.transform
    })
    m.on('rotateEnd', (e) => {
      const el = this.editor.selected
      const last = e.lastEvent as { rotation?: number } | undefined
      if (el && typeof last?.rotation === 'number') {
        const r = ((last.rotation % 360) + 360) % 360
        this.editor.setBox(el.id, { rotation: r > 180 ? r - 360 : r })
      } else this.render()
      finish()
    })
  }

  private bindPointer(): void {
    const down = (ev: PointerEvent) => {
      const target = ev.target as HTMLElement
      // Handles and guides belong to Moveable.
      if (target.closest('.moveable-control-box')) return
      const node = target.closest<HTMLElement>('.qd-el')
      if (!node) {
        if (target.closest('.qd-sheet') || target === this.stage) this.editor.select(null)
        return
      }
      const id = node.dataset.qdId ?? null
      if (id !== this.editor.selectedId) {
        this.editor.select(id)
        // Start dragging at once, without a second press.
        if (!this.editor.selected?.locked) this.moveable.dragStart(ev)
      }
    }
    const key = (ev: KeyboardEvent) => {
      const el = this.editor.selected
      const step = ev.shiftKey ? 5 : 1
      const dir = this.mirrored() ? -1 : 1
      const moves: Record<string, [number, number]> = { ArrowLeft: [-step * dir, 0], ArrowRight: [step * dir, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
      if (el && moves[ev.key]) {
        ev.preventDefault()
        this.editor.nudge(...moves[ev.key]!)
      } else if (el && (ev.key === 'Delete' || ev.key === 'Backspace')) {
        ev.preventDefault()
        this.editor.remove(el.id)
      } else if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault()
        if (ev.shiftKey) this.editor.redo()
        else this.editor.undo()
      } else if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'd' && el) {
        ev.preventDefault()
        this.editor.duplicate(el.id)
      } else if (ev.key === 'Escape') this.editor.select(null)
    }
    this.stage.addEventListener('pointerdown', down)
    this.stage.addEventListener('keydown', key)
    this.off.push(() => this.stage.removeEventListener('pointerdown', down), () => this.stage.removeEventListener('keydown', key))
  }

  destroy(): void {
    this.off.forEach((f) => f())
    this.resize?.disconnect()
    this.moveable.destroy()
    this.container.replaceChildren()
  }
}
