import type { Labels, QuartzDesignerElement, UploadAsset } from '@quartz-solutions/designer-element'
import { defineQuartzDesigner } from '@quartz-solutions/designer-element'
import type { Locale, QuartzEditor, Template, VariableData, VariableDefinition } from '@quartz-solutions/designer-core'
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef, watch, type PropType } from 'vue'

export type { Labels, UploadAsset }
export * from '@quartz-solutions/designer-core'
export { useDesigner, QuartzCanvasView, type DesignerState } from './headless'

/**
 * <QuartzDesigner v-model="template" />: the Vue face of <quartz-designer>.
 * It creates the web component itself, so apps need no custom-element config.
 */
export const QuartzDesigner = defineComponent({
  name: 'QuartzDesigner',
  props: {
    modelValue: { type: Object as PropType<Template>, required: true },
    /** The language being edited; use v-model:locale to follow it. */
    locale: { type: String as PropType<Locale>, default: '' },
    /** The language of the editor's own words: 'en' or 'ar'. */
    uiLocale: { type: String, default: 'en' },
    variables: { type: Array as PropType<VariableDefinition[]>, default: undefined },
    sample: { type: Object as PropType<VariableData>, default: undefined },
    /** Asset id → URL, for images already uploaded. */
    assets: { type: Object as PropType<Record<string, string>>, default: () => ({}) },
    logoUrl: { type: String, default: null },
    uploadAsset: { type: Function as PropType<UploadAsset>, default: null },
    fonts: { type: Array as PropType<string[]>, default: undefined },
    labels: { type: Object as PropType<Partial<Labels>>, default: undefined },
    /** 'light', 'dark' or '' to follow the system. */
    theme: { type: String as PropType<'light' | 'dark' | ''>, default: '' },
  },
  emits: {
    'update:modelValue': (_t: Template) => true,
    'update:locale': (_l: Locale) => true,
    select: (_id: string | null) => true,
  },
  setup(props, { emit, expose }) {
    const host = ref<HTMLDivElement | null>(null)
    const el = shallowRef<QuartzDesignerElement | null>(null)

    const apply = (node: QuartzDesignerElement) => {
      node.template = props.modelValue
      if (props.locale) node.locale = props.locale
      node.uiLocale = props.uiLocale
      if (props.variables) node.variables = props.variables
      node.sample = props.sample ?? null
      node.assets = props.assets
      node.logoUrl = props.logoUrl
      node.uploadAsset = props.uploadAsset
      if (props.fonts) node.fonts = props.fonts
      if (props.labels) node.labels = props.labels
      if (props.theme) node.setAttribute('theme', props.theme)
      else node.removeAttribute('theme')
    }

    onMounted(() => {
      defineQuartzDesigner()
      const node = document.createElement('quartz-designer')
      apply(node)
      node.addEventListener('qd-change', (e) => emit('update:modelValue', (e as CustomEvent<Template>).detail))
      node.addEventListener('qd-locale', (e) => emit('update:locale', (e as CustomEvent<Locale>).detail))
      node.addEventListener('qd-select', (e) => emit('select', (e as CustomEvent<string | null>).detail))
      host.value!.append(node)
      el.value = node
    })
    onBeforeUnmount(() => el.value?.remove())

    watch(() => ({ ...props }), () => el.value && apply(el.value), { deep: false })
    watch(() => props.modelValue, (t) => {
      if (el.value) el.value.template = t
    })

    expose({
      /** The editing engine: undo(), redo(), select(), add()… */
      get engine(): QuartzEditor | null {
        return el.value?.engine ?? null
      },
      getTemplate: (): Template | null => el.value?.getTemplate() ?? null,
    })

    return () => h('div', { ref: host, class: 'quartz-designer-host', style: 'display:contents' })
  },
})

export default QuartzDesigner
