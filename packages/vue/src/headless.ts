import {
  QuartzCanvas,
  QuartzEditor,
  type CanvasOptions,
  type DesignElement,
  type EditorOptions,
  type Locale,
  type PreviewMode,
  type Template,
} from '@quartz-solutions/designer-core'
import { defineComponent, h, markRaw, onBeforeUnmount, onMounted, ref, shallowRef, watch, type PropType, type Ref, type ShallowRef } from 'vue'

export interface DesignerState {
  /** The editing engine: add(), update(), select(), undo()… Not reactive itself. */
  editor: QuartzEditor
  /** The template after the last committed change. */
  template: ShallowRef<Template>
  selectedId: Ref<string | null>
  /** The selected element, refreshed on every change. */
  selected: ShallowRef<DesignElement | null>
  locale: Ref<Locale>
  mode: Ref<PreviewMode>
  canUndo: Ref<boolean>
  canRedo: Ref<boolean>
  /** Replaces the whole template (history starts again). */
  load: (template: Template) => void
  /** Stops listening to the editor; called for you when the owning component unmounts. */
  dispose: () => void
}

/**
 * The editor as Vue state, for apps that draw their own toolbar, layers and
 * properties panels around <QuartzCanvasView>. Nothing here renders UI.
 */
export function useDesigner(initial: Template, options: EditorOptions = {}): DesignerState {
  const editor = markRaw(new QuartzEditor(initial, options))
  const template = shallowRef(editor.toJSON())
  const selectedId = ref<string | null>(editor.selectedId)
  const selected = shallowRef<DesignElement | null>(editor.selected)
  const locale = ref<Locale>(editor.locale)
  const mode = ref<PreviewMode>(editor.mode)
  const canUndo = ref(editor.canUndo)
  const canRedo = ref(editor.canRedo)

  const refreshSelection = () => {
    selectedId.value = editor.selectedId
    const el = editor.selected
    selected.value = el ? (JSON.parse(JSON.stringify(el)) as DesignElement) : null
  }
  const off = [
    editor.on('change', () => {
      template.value = editor.toJSON()
      refreshSelection()
    }),
    editor.on('select', refreshSelection),
    editor.on('locale', (l) => (locale.value = l)),
    editor.on('mode', (m) => (mode.value = m)),
    editor.on('history', (hist) => {
      canUndo.value = hist.canUndo
      canRedo.value = hist.canRedo
    }),
  ]
  const dispose = () => off.splice(0).forEach((f) => f())
  try {
    onBeforeUnmount(dispose)
  } catch {
    // Used outside a component: the caller disposes.
  }

  return {
    editor,
    template,
    selectedId,
    selected,
    locale,
    mode,
    canUndo,
    canRedo,
    load: (t: Template) => {
      editor.load(t)
      template.value = editor.toJSON()
      refreshSelection()
    },
    dispose,
  }
}

/**
 * Only the page: select, drag, resize and rotate on a scaled sheet. Bring your
 * own buttons and panels and drive them through useDesigner().
 */
export const QuartzCanvasView = defineComponent({
  name: 'QuartzCanvasView',
  props: {
    editor: { type: Object as PropType<QuartzEditor>, required: true },
    /** Asset id → URL, for images already uploaded. */
    assets: { type: Object as PropType<Record<string, string>>, default: () => ({}) },
    logoUrl: { type: String, default: null },
    sample: { type: Object as PropType<CanvasOptions['sample']>, default: undefined },
    zoom: { type: [String, Number] as PropType<CanvasOptions['zoom']>, default: 'fit' },
    padding: { type: Number, default: 24 },
    rotationStep: { type: Number, default: 1 },
    placeholders: { type: Object as PropType<CanvasOptions['placeholders']>, default: undefined },
  },
  setup(props, { expose }) {
    const host = ref<HTMLDivElement | null>(null)
    let canvas: QuartzCanvas | null = null
    const options = (): CanvasOptions => ({
      resolveAsset: (id) => props.assets[id] ?? null,
      logoUrl: props.logoUrl,
      sample: props.sample,
      zoom: props.zoom,
      padding: props.padding,
      rotationStep: props.rotationStep,
      placeholders: props.placeholders,
    })

    onMounted(() => {
      canvas = new QuartzCanvas(host.value!, props.editor, options())
    })
    onBeforeUnmount(() => {
      canvas?.destroy()
      canvas = null
    })
    watch(
      () => [props.assets, props.logoUrl, props.sample, props.zoom, props.padding, props.rotationStep, props.placeholders],
      () => canvas?.setOptions(options()),
    )
    watch(
      () => props.editor,
      (editor) => {
        canvas?.destroy()
        if (host.value) canvas = new QuartzCanvas(host.value, editor, options())
      },
    )

    expose({
      /** Page millimetres under a screen point, e.g. for a drop from your own toolbar. */
      pointToMm: (x: number, y: number) => canvas?.pointToMm(x, y) ?? null,
      get zoom() {
        return canvas?.zoom ?? 1
      },
    })

    return () => h('div', { ref: host, class: 'quartz-canvas-view', style: 'width:100%;height:100%' })
  },
})
