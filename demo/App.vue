<script setup lang="ts">
import { QuartzDesigner, renderDocument, validateTemplate, type Template } from '@quartz-designer/vue'
import { computed, ref, shallowRef, watch, watchEffect } from 'vue'
import { EXAMPLES, sampleOf, type Example } from './examples'
import { DEMO_ASSETS, LOGO, uploadInBrowser } from './sample'
import Thumb from './Thumb.vue'

type Ui = 'en' | 'ar'
const examples: Example[] = EXAMPLES.map((make) => make())
const current = shallowRef<Example>(examples[0]!)
const template = ref<Template>(structuredClone(current.value.template))
const locale = ref('en')
const ui = ref<Ui>('en')
const theme = ref<'' | 'light' | 'dark'>('')
const assets = ref<Record<string, string>>({ ...DEMO_ASSETS })
const notice = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const T = {
  en: {
    tagline: 'Design printable layouts in the browser',
    lead: 'Certificates, receipts, event passes, labels. Drag and drop, English and Arabic, one JSON format, and the same HTML on screen and in the PDF.',
    pills: ['Any framework or none', 'Right-to-left built in', 'Sizes in millimetres', 'MIT licence'],
    examples: 'Start from an example', editing: 'Editing',
    valid: 'Template valid', problems: (n: number) => `${n} problem${n === 1 ? '' : 's'}`,
    preview: 'Print preview', export: 'Export JSON', import: 'Import JSON', reset: 'Reset',
    imported: 'Design imported.', badFile: 'That file is not a Quartz template.', plain: 'Plain HTML demo',
    footer: 'Quartz-Designer is open source under the MIT licence. Built as a web component: works in Vue, React, Angular, Svelte or plain HTML.',
    theme: 'Theme', language: 'Language',
  },
  ar: {
    tagline: 'صمّم صفحات قابلة للطباعة في المتصفح',
    lead: 'شهادات وفواتير وبطاقات فعاليات وملصقات. سحب وإفلات، عربي وإنجليزي، صيغة JSON واحدة، ونفس الصفحة على الشاشة وفي ملف PDF.',
    pills: ['مع أي إطار عمل أو بدونه', 'دعم كامل للعربية', 'المقاسات بالمليمتر', 'رخصة MIT'],
    examples: 'ابدأ من مثال', editing: 'تحرير',
    valid: 'القالب سليم', problems: (n: number) => `${n} مشكلة`,
    preview: 'معاينة الطباعة', export: 'تصدير JSON', import: 'استيراد JSON', reset: 'إعادة',
    imported: 'تم استيراد التصميم.', badFile: 'هذا الملف ليس قالب Quartz.', plain: 'نسخة HTML بدون إطار',
    footer: 'Quartz-Designer مفتوح المصدر برخصة MIT. مبني كمكوّن ويب: يعمل مع Vue، React، Angular، Svelte أو HTML عادي.',
    theme: 'المظهر', language: 'اللغة',
  },
}
const t = computed(() => T[ui.value])
const sample = computed(() => sampleOf(current.value))
const check = computed(() => validateTemplate(template.value, { variables: current.value.variables.map((v) => v.key) }))

watchEffect(() => {
  document.documentElement.dir = ui.value === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.lang = ui.value
  if (theme.value) document.documentElement.dataset.theme = theme.value
  else delete document.documentElement.dataset.theme
})
watch(ui, (l) => (locale.value = l))

function open(example: Example) {
  current.value = example
  template.value = structuredClone(example.template)
  document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function upload(file: File) {
  const asset = await uploadInBrowser(file)
  assets.value = { ...assets.value, [asset.id]: asset.url }
  return asset
}

function flash(message: string) {
  notice.value = message
  setTimeout(() => (notice.value = ''), 2600)
}

/** The exact HTML a server would print to PDF with headless Chrome. */
function preview() {
  const html = renderDocument(template.value, {
    locale: locale.value,
    data: sample.value,
    resolveAsset: (id) => assets.value[id] ?? null,
    logoUrl: LOGO,
    title: current.value.title[ui.value],
    css: "@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700&family=Inter:wght@400;600;700&display=swap');body{background:#e5e7eb}@media screen{.qd-page{margin:24px auto;box-shadow:0 8px 30px rgba(0,0,0,.18)}}",
  })
  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(html)
  w.document.close()
}

function exportJson() {
  const blob = new Blob([JSON.stringify(template.value, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${current.value.id}.quartz.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

async function importJson(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const data = JSON.parse(await file.text())
    if (!validateTemplate(data).valid) throw new Error('invalid')
    template.value = data
    flash(t.value.imported)
  } catch {
    flash(t.value.badFile)
  }
}

function reset() {
  template.value = structuredClone(current.value.template)
}

function cycleTheme() {
  theme.value = theme.value === '' ? 'dark' : theme.value === 'dark' ? 'light' : ''
}
</script>

<template>
  <div class="app">
    <header class="nav">
      <a class="brand" href="./vue.html">
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M16 2 28 9v14l-12 7L4 23V9z" fill="#16787f"/><path d="M16 2v28M4 9l24 14M28 9 4 23" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/></svg>
        <b>Quartz-Designer</b><span class="ver">v0.1</span>
      </a>
      <span class="grow" />
      <a class="link" href="./index.html">{{ t.plain }}</a>
      <div class="seg" role="radiogroup" :aria-label="t.language">
        <button :class="{ on: ui === 'en' }" @click="ui = 'en'">EN</button>
        <button :class="{ on: ui === 'ar' }" @click="ui = 'ar'">عربي</button>
      </div>
      <button class="icon" :title="t.theme" :aria-label="t.theme" @click="cycleTheme">
        <svg v-if="theme === 'dark'" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
        <svg v-else-if="theme === 'light'" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
      </button>
    </header>

    <section class="hero">
      <h1>{{ t.tagline }}</h1>
      <p>{{ t.lead }}</p>
      <ul class="pills"><li v-for="p in t.pills" :key="p">{{ p }}</li></ul>
    </section>

    <section class="gallery" :aria-label="t.examples">
      <h2>{{ t.examples }}</h2>
      <div class="cards">
        <button v-for="ex in examples" :key="ex.id" class="card" :class="{ on: ex.id === current.id }" @click="open(ex)">
          <div class="shot"><Thumb :template="ex.template" :sample="sampleOf(ex)" :locale="ui" :width="Math.min(200, (136 * ex.template.page.widthMm) / ex.template.page.heightMm)" /></div>
          <div class="meta">
            <b>{{ ex.title[ui] }}</b>
            <span class="fmt">{{ ex.format }}</span>
          </div>
          <p>{{ ex.description[ui] }}</p>
        </button>
      </div>
    </section>

    <section id="workspace" class="workspace">
      <div class="bar">
        <div class="title"><span class="muted">{{ t.editing }}</span> <b>{{ current.title[ui] }}</b> <span class="fmt">{{ current.format }}</span></div>
        <span class="status" :class="check.valid ? 'ok' : 'bad'">{{ check.valid ? t.valid : t.problems(check.issues.length) }}</span>
        <span class="grow" />
        <button class="btn" @click="reset">{{ t.reset }}</button>
        <button class="btn" @click="fileInput?.click()">{{ t.import }}</button>
        <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="importJson">
        <button class="btn" @click="exportJson">{{ t.export }}</button>
        <button class="btn primary" @click="preview">{{ t.preview }}</button>
      </div>
      <QuartzDesigner
        :key="current.id"
        v-model="template"
        v-model:locale="locale"
        :ui-locale="ui"
        :variables="current.variables"
        :sample="sample"
        :logo-url="LOGO"
        :assets="assets"
        :upload-asset="upload"
        :fonts="['Cairo', 'Inter', 'Amiri', 'Noto Naskh Arabic', 'Tajawal']"
        :theme="theme"
        class="designer"
      />
    </section>

    <footer class="foot">{{ t.footer }}</footer>
    <div v-if="notice" class="toast" role="status">{{ notice }}</div>
  </div>
</template>

<style>
:root { --bg: #f4f5f9; --surface: #ffffff; --fg: #1f2433; --muted: #6b7083; --border: #e4e6ee; --primary: #16787f; --primary-soft: #e2f1f2; --ok: #15803d; --bad: #dc2626; color-scheme: light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { --bg: #14151c; --surface: #1e2029; --fg: #e8e9f0; --muted: #9b9eb0; --border: #2f3240; --primary-soft: #183a3d; color-scheme: dark; } }
:root[data-theme='dark'] { --bg: #14151c; --surface: #1e2029; --fg: #e8e9f0; --muted: #9b9eb0; --border: #2f3240; --primary-soft: #183a3d; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--fg); font: 14px/1.5 Inter, system-ui, -apple-system, 'Segoe UI', sans-serif; }
html[dir='rtl'] body { font-family: Cairo, Inter, system-ui, sans-serif; }
</style>

<style scoped>
.app { max-width: 1440px; margin: 0 auto; padding: 0 20px 28px; }
.nav { display: flex; align-items: center; gap: 12px; height: 64px; position: sticky; top: 0; z-index: 5; background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(8px); }
.brand { display: inline-flex; align-items: center; gap: 8px; color: var(--fg); text-decoration: none; font-size: 16px; }
.ver { font-size: 11px; color: var(--primary); background: var(--primary-soft); border-radius: 999px; padding: 1px 8px; }
.grow { flex: 1; }
.link { color: var(--primary); text-decoration: none; font-weight: 500; }
.seg { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: var(--surface); }
.seg button { border: 0; background: transparent; color: var(--fg); padding: 6px 12px; font: inherit; cursor: pointer; }
.seg button.on { background: var(--primary); color: #fff; }
.icon { width: 36px; height: 36px; display: grid; place-items: center; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--fg); cursor: pointer; }
.hero { padding: 28px 0 8px; max-width: 820px; }
.hero h1 { font-size: clamp(26px, 4vw, 40px); line-height: 1.15; margin: 0 0 10px; letter-spacing: -.5px; }
.hero p { margin: 0; color: var(--muted); font-size: 16px; }
.pills { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 16px 0 0; }
.pills li { border: 1px solid var(--border); background: var(--surface); border-radius: 999px; padding: 4px 12px; font-size: 13px; }
.gallery h2 { font-size: 13px; margin: 26px 0 12px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .6px; }
.cards { display: flex; gap: 14px; overflow-x: auto; padding: 2px 2px 14px; scroll-snap-type: x proximity; }
.card { flex: none; width: 236px; display: grid; gap: 8px; align-content: start; text-align: start; padding: 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); color: var(--fg); font: inherit; cursor: pointer; scroll-snap-align: start; transition: border-color .15s, box-shadow .15s, transform .15s; }
.card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(15, 23, 42, .1); }
.card.on { border-color: var(--primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary) 35%, transparent); }
.shot { height: 150px; display: grid; place-items: center; background: repeating-conic-gradient(color-mix(in srgb, var(--border) 55%, transparent) 0 25%, transparent 0 50%) 0 0 / 14px 14px; border-radius: 8px; overflow: hidden; }
.meta { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.fmt { font-size: 11px; color: var(--muted); border: 1px solid var(--border); border-radius: 999px; padding: 0 8px; white-space: nowrap; }
.card p { margin: 0; font-size: 12.5px; color: var(--muted); }
.workspace { margin-top: 18px; scroll-margin-top: 72px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; }
.title { font-size: 15px; display: inline-flex; align-items: center; gap: 6px; }
.muted { color: var(--muted); }
.status { font-size: 12px; border-radius: 999px; padding: 2px 10px; }
.status.ok { color: var(--ok); background: color-mix(in srgb, var(--ok) 12%, transparent); }
.status.bad { color: var(--bad); background: color-mix(in srgb, var(--bad) 12%, transparent); }
.btn { height: 34px; padding: 0 14px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--fg); font: inherit; font-weight: 500; cursor: pointer; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.btn.primary { background: var(--primary); border-color: var(--primary); color: #fff; }
.designer { height: min(820px, calc(100vh - 140px)); min-height: 560px; --qd-surface: var(--surface); --qd-bg: var(--bg); --qd-fg: var(--fg); --qd-muted: var(--muted); --qd-border: var(--border); --qd-radius: 12px; }
.foot { margin-top: 26px; color: var(--muted); font-size: 13px; text-align: center; }
.toast { position: fixed; inset-inline: 0; bottom: 20px; margin: auto; width: fit-content; background: var(--fg); color: var(--bg); padding: 10px 16px; border-radius: 10px; font-size: 13px; }
@media (max-width: 700px) { .app { padding: 0 12px 20px; } .hero { padding-top: 12px; } .designer { height: auto; min-height: 0; } .link { display: none; } }
</style>
