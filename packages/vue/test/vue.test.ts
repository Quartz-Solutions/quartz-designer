import { createTemplate, type Template } from '@quartz-solutions/designer-core'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { QuartzCanvasView, QuartzDesigner, useDesigner, type DesignerState } from '../src'

describe('<QuartzDesigner>', () => {
  it('creates the web component, passes the template and emits edits for v-model', async () => {
    const template = ref<Template>(createTemplate())
    const wrapper = mount(QuartzDesigner, {
      props: { modelValue: template.value, 'onUpdate:modelValue': (t: Template) => (template.value = t), uiLocale: 'ar' },
      attachTo: document.body,
    })
    await nextTick()
    const el = wrapper.element.querySelector('quartz-designer') as HTMLElement & { engine: { add: (t: string) => void }; uiLocale: string }
    expect(el).toBeTruthy()
    expect(el.uiLocale).toBe('ar')

    el.engine.add('text')
    expect(template.value.elements).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('useDesigner + <QuartzCanvasView>', () => {
  it('keeps Vue state in step with the editor and draws only the page', async () => {
    let state!: DesignerState
    const Host = defineComponent({
      setup() {
        state = useDesigner(createTemplate())
        return () => h(QuartzCanvasView, { editor: state.editor, rotationStep: 90 })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    await nextTick()

    const el = state.editor.add('text')
    state.editor.select(el.id)
    expect(state.template.value.elements).toHaveLength(1)
    expect(state.selectedId.value).toBe(el.id)
    expect(state.selected.value?.type).toBe('text')
    expect(state.canUndo.value).toBe(true)

    state.editor.update(el.id, { name: 'Title' })
    expect(state.selected.value?.name).toBe('Title')
    state.editor.undo()
    expect(state.selected.value?.name).not.toBe('Title')

    // The page is drawn, with no toolbar, panels or branding of its own.
    expect(wrapper.element.querySelector('.qd-page')).toBeTruthy()
    expect(wrapper.element.querySelector('button')).toBeNull()
    expect(wrapper.text()).not.toMatch(/quartz/i)
    wrapper.unmount()
  })
})
