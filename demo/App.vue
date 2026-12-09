<script setup lang="ts">
import { QuartzDesigner, renderDocument, validateTemplate, CERTIFICATE_VARIABLES, sampleData, type Template } from '@quartz-designer/vue'
import { computed, ref } from 'vue'
import { LOGO, sampleCertificate, uploadInBrowser } from './sample'

const template = ref<Template>(sampleCertificate())
const locale = ref('en')
const uiLocale = ref<'en' | 'ar'>('en')
const assets = ref<Record<string, string>>({})
const check = computed(() => validateTemplate(template.value, { variables: CERTIFICATE_VARIABLES.map((v) => v.key) }))

async function upload(file: File) {
  const asset = await uploadInBrowser(file)
  assets.value = { ...assets.value, [asset.id]: asset.url }
  return asset
}

/** What a server would send to headless Chrome for the PDF. */
function preview() {
  const html = renderDocument(template.value, {
    locale: locale.value,
    data: sampleData(CERTIFICATE_VARIABLES),
    resolveAsset: (id) => assets.value[id] ?? null,
    logoUrl: LOGO,
    css: "@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&family=Inter:wght@400;700&display=swap');",
  })
  const w = window.open('', '_blank')
  w?.document.write(html)
  w?.document.close()
}
</script>

<template>
  <header style="display:flex;gap:12px;align-items:center;padding:12px 16px;flex-wrap:wrap">
    <b>Quartz-Designer</b><span>Vue 3 · v-model</span>
    <a href="./index.html" style="color:#16787f">← Plain HTML version</a>
    <span style="flex:1" />
    <span :style="{ color: check.valid ? '#28a745' : '#e5484d' }">{{ check.valid ? 'Template valid' : `${check.issues.length} problems` }}</span>
    <label>Editor words
      <select v-model="uiLocale"><option value="en">English</option><option value="ar">العربية</option></select>
    </label>
    <button @click="preview">Print preview (final HTML)</button>
  </header>
  <main style="padding:0 16px 16px">
    <QuartzDesigner
      v-model="template"
      v-model:locale="locale"
      :ui-locale="uiLocale"
      :logo-url="LOGO"
      :assets="assets"
      :upload-asset="upload"
      style="height: calc(100vh - 90px)"
    />
    <p style="font-size:12px">Editing: {{ locale }} · {{ template.elements.length }} elements</p>
  </main>
</template>
