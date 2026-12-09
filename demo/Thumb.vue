<script setup lang="ts">
import { fitText, pageCss, renderPage, type Template, type VariableData } from '@quartz-designer/core'
import { onMounted, ref, watch } from 'vue'
import { DEMO_ASSETS, LOGO } from './sample'

/**
 * A live thumbnail of a design: the real renderer with sample data, inside
 * its own shadow root so every page keeps its own size and background.
 */
const props = defineProps<{ template: Template; sample: VariableData; locale: string; width?: number }>()
const host = ref<HTMLDivElement | null>(null)
const PX_PER_MM = 96 / 25.4

function draw() {
  const el = host.value
  if (!el) return
  const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
  const { widthMm, heightMm } = props.template.page
  const width = props.width ?? 220
  const scale = width / (widthMm * PX_PER_MM)
  const height = heightMm * PX_PER_MM * scale
  el.style.width = `${width}px`
  el.style.height = `${height}px`
  root.innerHTML = `<style>${pageCss(props.template)} :host{direction:ltr} .wrap{transform:scale(${scale});transform-origin:0 0;width:max-content;direction:ltr}</style><div class="wrap">${renderPage(props.template, { locale: props.locale, data: props.sample, mode: 'final', logoUrl: LOGO, resolveAsset: (id) => DEMO_ASSETS[id] ?? null })}</div>`
  fitText(root)
}

onMounted(draw)
watch(() => [props.template, props.locale, props.sample], draw)
</script>

<template>
  <div ref="host" class="thumb" aria-hidden="true" />
</template>

<style scoped>
.thumb { overflow: hidden; border-radius: 6px; box-shadow: 0 1px 2px rgba(15, 23, 42, .08), 0 4px 14px rgba(15, 23, 42, .1); background: #fff; flex: none; }
</style>
