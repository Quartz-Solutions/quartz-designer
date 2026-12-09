import Moveable from 'moveable'
import type { QuartzEditor } from './editor'
import { displayX, fitText, isRtl, pageCss, renderPage } from './render'
import type { AssetResolver, DesignElement, ElementType, VariableData } from './types'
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
  /**
   * Rotation snaps to this many degrees; 0 turns rotating off. Hosts whose
   * PDF engine only turns boxes in quarter turns pass 90. Default 1.
   */
  rotationStep?: number
}

const STYLE = `.qd-stage{position:relative;width:100%;height:100%;overflow:auto;outline:none}
.qd-sheet{position:relative;margin:0 auto}
.qd-scaler{position:absolute;left:0;top:0;transform-origin:0 0;box-shadow:0 6px 24px rgba(0,0,0,.14)}
.qd-stage .qd-el{cursor:move}
/* Locked layers are click-through (pick them in the layers list), so a locked
   full-page frame never catches clicks meant for the page. */
.qd-stage .qd-el[data-qd-locked]{pointer-events:none}
.qd-stage .qd-el.qd-selected{outline:1px solid transparent}
.qd-stage .qd-el:not(.qd-selected):hover{outline:1px dashed var(--qd-primary,#9a5d16)}
.qd-stage .moveable-control-box{--moveable-color:var(--qd-primary,#9a5d16)}
.qd-stage .moveable-control-box .moveable-line,.qd-stage .moveable-control-box .moveable-control{background:var(--qd-primary,#9a5d16)!important}
.qd-stage .moveable-control-box .moveable-control{border-color:#fff!important}
.qd-stage.qd-dropping .qd-scaler{outline:2px dashed var(--qd-primary,#9a5d16);outline-offset:4px}`

/** The drag-and-drop type a toolbar sets so the canvas knows what to add. */
export const DRAG_TYPE = 'application/x-quartz-element'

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
  /** The box of the element being dragged, taken from the gesture's own target. */
  private start: { id: string; x: number; y: number; w: number; h: number } | null = null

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
      throttleRotate: Math.max(1, options.rotationStep ?? 1),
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
    // Fit the whole page: a tall receipt fits the height, a wide certificate the width.
    const availableW = Math.max(100, this.container.clientWidth - pad * 2)
    const availableH = this.container.clientHeight > 0 ? Math.max(160, this.container.clientHeight - pad * 2) : Infinity
    this.zoomValue = zoom === 'fit' ? Math.min(2, availableW / w, availableH / h) || 1 : zoom
    this.scaler.style.transform = `scale(${this.zoomValue})`
    this.sheet.style.width = `${w * this.zoomValue}px`
    this.sheet.style.height = `${h * this.zoomValue}px`
    this.sheet.style.margin = `${pad}px auto`
    this.updateTarget()
  }

  /** A screen point as page millimetres (mirrored for right-to-left), or null off the page. */
  pointToMm(clientX: number, clientY: number): { xMm: number; yMm: number } | null {
    const r = this.scaler.getBoundingClientRect()
    if (!r.width) return null
    const { widthMm, heightMm } = this.editor.template.page
    let xMm = ((clientX - r.left) / r.width) * widthMm
    const yMm = ((clientY - r.top) / r.height) * heightMm
    if (xMm < 0 || yMm < 0 || xMm > widthMm || yMm > heightMm) return null
    if (this.mirrored()) xMm = widthMm - xMm
    return { xMm, yMm }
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
    this.moveable.rotatable = el?.type !== 'qr' && (this.options.rotationStep ?? 1) > 0
    this.moveable.throttleRotate = Math.max(1, this.options.rotationStep ?? 1)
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
    const begin = (e: { target: HTMLElement | SVGElement }) => {
      const el = this.editor.element((e.target as HTMLElement).dataset?.qdId ?? '')
      if (!el) {
        this.start = null
        return
      }
      this.start = { id: el.id, x: displayX(el, this.editor.template, this.editor.locale) * PX_PER_MM, y: el.yMm * PX_PER_MM, w: el.wMm * PX_PER_MM, h: Math.max(el.hMm, 0.1) * PX_PER_MM }
      this.editor.beginGesture()
    }
    /** The element this gesture started on, never whatever is selected now. */
    const target = () => (this.start ? this.editor.element(this.start.id) : null)
    const finish = () => {
      this.start = null
      this.editor.endGesture()
    }

    m.on('dragStart', begin)
    m.on('drag', (e) => {
      ;(e.target as HTMLElement).style.transform = e.transform
    })
    m.on('dragEnd', (e) => {
      const el = target()
      const last = e.lastEvent as { beforeTranslate?: number[] } | undefined
      if (el && this.start && last?.beforeTranslate) {
        const [tx = 0, ty = 0] = last.beforeTranslate
        this.commitBox(el, this.start.x + tx, this.start.y + ty, this.start.w, this.start.h)
      } else this.render()
      finish()
    })

    m.on('resizeStart', (e) => {
      begin(e)
      e.setOrigin(['%', '%'])
    })
    m.on('resize', (e) => {
      const t = e.target as HTMLElement
      t.style.width = `${e.width}px`
      t.style.height = `${e.height}px`
      t.style.transform = e.drag.transform
    })
    m.on('resizeEnd', (e) => {
      const el = target()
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
      const el = target()
      const last = e.lastEvent as { rotation?: number } | undefined
      if (el && typeof last?.rotation === 'number') {
        const step = Math.max(1, this.options.rotationStep ?? 1)
        const r = ((Math.round(last.rotation / step) * step % 360) + 360) % 360
        this.editor.setBox(el.id, { rotation: r > 180 ? r - 360 : r })
      } else this.render()
      finish()
    })
  }

  private bindPointer(): void {
    const down = (ev: MouseEvent | TouchEvent) => {
      if ('button' in ev && ev.button !== 0) return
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
        // Press and drag in one go: this first press moves the element itself.
        // Later presses on the selected element go to Moveable (snap, resize, rotate).
        const el = id ? this.editor.element(id) : null
        if (el && !el.locked) this.pressDrag(el, node, ev)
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
    // Elements dragged in from a toolbar (HTML drag and drop).
    const TYPES = ['text', 'image', 'logo', 'signature', 'qr', 'shape']
    const accepts = (ev: DragEvent) => !!ev.dataTransfer && Array.from(ev.dataTransfer.types).includes(DRAG_TYPE)
    const over = (ev: DragEvent) => {
      if (!accepts(ev)) return
      ev.preventDefault()
      ev.dataTransfer!.dropEffect = 'copy'
      this.stage.classList.add('qd-dropping')
    }
    const leave = (ev: DragEvent) => {
      if (!this.stage.contains(ev.relatedTarget as Node | null)) this.stage.classList.remove('qd-dropping')
    }
    const drop = (ev: DragEvent) => {
      this.stage.classList.remove('qd-dropping')
      if (!accepts(ev)) return
      ev.preventDefault()
      const type = ev.dataTransfer!.getData(DRAG_TYPE)
      if (!TYPES.includes(type)) return
      const at = this.pointToMm(ev.clientX, ev.clientY) ?? { xMm: this.editor.template.page.widthMm / 2, yMm: this.editor.template.page.heightMm / 2 }
      this.editor.add(type as ElementType, at, 'center')
      this.stage.focus()
    }
    this.stage.addEventListener('dragover', over)
    this.stage.addEventListener('dragleave', leave)
    this.stage.addEventListener('drop', drop)
    this.off.push(() => this.stage.removeEventListener('dragover', over), () => this.stage.removeEventListener('dragleave', leave), () => this.stage.removeEventListener('drop', drop))

    this.stage.addEventListener('mousedown', down)
    this.stage.addEventListener('touchstart', down, { passive: true })
    this.stage.addEventListener('keydown', key)
    this.off.push(() => this.stage.removeEventListener('mousedown', down), () => this.stage.removeEventListener('touchstart', down), () => this.stage.removeEventListener('keydown', key))
  }

  /**
   * Moves an element that was not selected yet, straight from the press that
   * selected it. Moves under 3 px are a click, not a drag.
   */
  private pressDrag(el: DesignElement, node: HTMLElement, ev: MouseEvent | TouchEvent): void {
    const point = (e: MouseEvent | TouchEvent) => ('touches' in e ? (e.touches[0] ?? e.changedTouches[0]) : e) as { clientX: number; clientY: number } | undefined
    const first = point(ev)
    if (!first) return
    const win = this.stage.ownerDocument.defaultView ?? window
    const zoom = this.zoomValue || 1
    const start = { x: displayX(el, this.editor.template, this.editor.locale) * PX_PER_MM, y: el.yMm * PX_PER_MM, w: el.wMm * PX_PER_MM, h: Math.max(el.hMm, 0.1) * PX_PER_MM }
    const rotate = el.rotation ? ` rotate(${el.rotation}deg)` : ''
    let dx = 0
    let dy = 0
    let moving = false

    const move = (e: MouseEvent | TouchEvent) => {
      const p = point(e)
      if (!p) return
      dx = (p.clientX - first.clientX) / zoom
      dy = (p.clientY - first.clientY) / zoom
      if (!moving && Math.hypot(dx, dy) < 3) return
      if (!moving) {
        moving = true
        this.editor.beginGesture()
      }
      if (e.cancelable) e.preventDefault()
      // Keep the element on the page while it follows the pointer.
      const { widthMm, heightMm } = this.editor.template.page
      dx = Math.min(Math.max(dx, -start.x), widthMm * PX_PER_MM - start.x - start.w)
      dy = Math.min(Math.max(dy, -start.y), heightMm * PX_PER_MM - start.y - start.h)
      node.style.transform = `translate(${dx}px, ${dy}px)${rotate}`
      this.moveable.updateRect()
    }
    const up = () => {
      win.removeEventListener('mousemove', move)
      win.removeEventListener('touchmove', move)
      win.removeEventListener('mouseup', up)
      win.removeEventListener('touchend', up)
      win.removeEventListener('touchcancel', up)
      if (!moving) return
      const current = this.editor.element(el.id)
      if (current) this.commitBox(current, start.x + dx, start.y + dy, start.w, start.h)
      this.editor.endGesture()
    }
    win.addEventListener('mousemove', move)
    win.addEventListener('touchmove', move, { passive: false })
    win.addEventListener('mouseup', up)
    win.addEventListener('touchend', up)
    win.addEventListener('touchcancel', up)
  }

  destroy(): void {
    this.off.forEach((f) => f())
    this.resize?.disconnect()
    this.moveable.destroy()
    this.container.replaceChildren()
  }
}
