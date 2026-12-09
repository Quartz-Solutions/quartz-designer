import { createTemplate, type Template } from '@quartz-solutions/designer-core'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { QuartzDesigner } from '../src'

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
