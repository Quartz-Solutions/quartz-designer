<script setup lang="ts">
import { QuartzDesigner, renderDocument, validateTemplate, type Template } from '@quartz-solutions/designer-vue'
import { computed, ref, shallowRef, watch, watchEffect } from 'vue'
import { EXAMPLES, sampleOf, type Example } from './examples'
import { DEMO_ASSETS, LOGO, LOGO_LIGHT, uploadInBrowser } from './sample'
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
    eyebrow: 'Open source · by Quartz', tagline: 'Design your', taglineEm: 'printables.',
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
    eyebrow: 'مفتوح المصدر · من Quartz', tagline: 'صمّم', taglineEm: 'مطبوعاتك.',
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
const media = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null
const systemDark = ref(!!media?.matches)
media?.addEventListener('change', (e) => (systemDark.value = e.matches))
const dark = computed(() => (theme.value ? theme.value === 'dark' : systemDark.value))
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
    css: "@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&family=Almarai:wght@400;700&family=Cairo:wght@400;600;700&display=swap');body{background:#ebe5d8}@media screen{.qd-page{margin:24px auto;box-shadow:0 8px 30px rgba(0,0,0,.18)}}",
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
      <a class="brand" href="./vue.html" aria-label="Quartz-Designer">
        <img :src="dark ? LOGO_LIGHT : LOGO" alt="Quartz" height="26">
        <span class="sub">Designer</span><span class="ver">v0.1</span>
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
      <p class="eyebrow">{{ t.eyebrow }}</p>
      <h1>{{ t.tagline }} <em>{{ t.taglineEm }}</em></h1>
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
        :fonts="['Fraunces', 'Inter', 'JetBrains Mono', 'Almarai', 'Cairo', 'Noto Naskh Arabic']"
        :theme="theme"
        class="designer"
      />
    </section>

    <footer class="foot"><span>{{ t.footer }}</span><a href="https://quartz-solutions.net/" target="_blank" rel="noopener">quartz-solutions.net</a></footer>
    <div v-if="notice" class="toast" role="status">{{ notice }}</div>
  </div>
</template>

<style>
/* Quartz brand (quartz-solutions.net): paper and ink, ochre accent, Fraunces headings, square corners. */
:root {
  --paper: #f5f1e8; --paper-2: #ebe5d8; --surface: #fbf9f4; --ink: #1b1813; --muted: rgba(27, 24, 19, .66);
  --line: rgba(27, 24, 19, .12); --accent: #9a5d16; --on-accent: #f5f1e8; --dot: #dfaa5b; --ok: #3f6212; --bad: #b42318;
  --serif: Fraunces, Almarai, Georgia, serif; --sans: Inter, Almarai, system-ui, sans-serif; --mono: 'JetBrains Mono', ui-monospace, Menlo, monospace;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) { --paper: #1a1814; --paper-2: #221f1a; --surface: #23201b; --ink: #ece4d3; --muted: rgba(236, 228, 211, .62); --line: rgba(236, 228, 211, .12); --accent: #e8a84a; --on-accent: #0e0d0b; --ok: #a3c45a; --bad: #f87171; color-scheme: dark; }
}
:root[data-theme='dark'] { --paper: #1a1814; --paper-2: #221f1a; --surface: #23201b; --ink: #ece4d3; --muted: rgba(236, 228, 211, .62); --line: rgba(236, 228, 211, .12); --accent: #e8a84a; --on-accent: #0e0d0b; --ok: #a3c45a; --bad: #f87171; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 15px/1.55 var(--sans); }
::selection { background: var(--dot); color: #1b1813; }
</style>

<style scoped>
.app { max-width: 1440px; margin: 0 auto; padding: 0 24px 32px; }
.nav { display: flex; align-items: center; gap: 14px; height: 72px; position: sticky; top: 0; z-index: 5; background: color-mix(in srgb, var(--paper) 86%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); margin: 0 -24px; padding: 0 24px; }
.brand { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; }
.brand img { display: block; height: 26px; width: auto; }
.sub { font-family: var(--mono); font-size: 11px; letter-spacing: 1.6px; text-transform: uppercase; color: var(--muted); padding-inline-start: 10px; border-inline-start: 1px solid var(--line); }
.ver { font-family: var(--mono); font-size: 10.5px; color: var(--accent); border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent); padding: 1px 6px; }
.grow { flex: 1; }
.link { color: var(--ink); text-decoration: underline; text-decoration-color: var(--accent); text-underline-offset: 5px; font-size: 14px; font-weight: 500; }
.seg { display: inline-flex; border: 1px solid var(--line); background: var(--surface); }
.seg button { border: 0; background: transparent; color: var(--ink); padding: 7px 12px; font: 500 13px var(--sans); cursor: pointer; }
.seg button.on { background: var(--ink); color: var(--paper); }
.icon { width: 38px; height: 38px; display: grid; place-items: center; border: 1px solid var(--line); background: var(--surface); color: var(--ink); cursor: pointer; }
.hero { padding: 56px 0 12px; max-width: 900px; }
.hero .eyebrow { font-family: var(--mono); font-size: 11.5px; letter-spacing: 2px; text-transform: uppercase; color: var(--accent); margin: 0 0 18px; }
.hero h1 { font-family: var(--serif); font-weight: 400; font-size: clamp(44px, 7vw, 92px); line-height: .98; letter-spacing: -0.02em; margin: 0 0 22px; }
.hero h1 em { font-style: italic; color: var(--accent); }
.hero p:not(.eyebrow) { margin: 0; color: var(--muted); font-size: 19px; max-width: 680px; }
.pills { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 26px 0 0; }
.pills li { border: 1px solid var(--line); background: var(--surface); padding: 5px 12px; font: 11.5px var(--mono); letter-spacing: .6px; text-transform: uppercase; }
.gallery h2 { font: 500 11.5px var(--mono); letter-spacing: 2px; text-transform: uppercase; color: var(--muted); margin: 44px 0 14px; display: flex; align-items: center; gap: 12px; }
.gallery h2::after { content: ''; flex: 1; height: 1px; background: var(--line); }
.cards { display: flex; gap: 14px; overflow-x: auto; padding: 2px 2px 16px; scroll-snap-type: x proximity; }
.card { flex: none; width: 240px; display: grid; gap: 8px; align-content: start; text-align: start; padding: 12px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); font: inherit; cursor: pointer; scroll-snap-align: start; transition: border-color .15s, transform .15s, box-shadow .15s; }
.card:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--accent) 50%, transparent); box-shadow: 0 10px 24px rgba(27, 24, 19, .08); }
.card.on { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.shot { height: 152px; display: grid; place-items: center; background: var(--paper-2); overflow: hidden; }
.meta { display: flex; align-items: baseline; gap: 8px; justify-content: space-between; }
.meta b { font: 600 17px/1.2 var(--serif); }
.fmt { font: 10.5px var(--mono); letter-spacing: .4px; color: var(--muted); border: 1px solid var(--line); padding: 1px 6px; white-space: nowrap; }
.card p { margin: 0; font-size: 13px; color: var(--muted); }
.workspace { margin-top: 26px; scroll-margin-top: 80px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.title { display: inline-flex; align-items: baseline; gap: 8px; }
.title b { font: 500 24px/1.1 var(--serif); }
.muted { font: 11px var(--mono); letter-spacing: 1.4px; text-transform: uppercase; color: var(--muted); }
.status { font: 10.5px var(--mono); letter-spacing: .6px; text-transform: uppercase; padding: 3px 8px; border: 1px solid currentColor; }
.status.ok { color: var(--ok); }
.status.bad { color: var(--bad); }
.btn { height: 38px; padding: 0 16px; border: 1px solid var(--ink); background: transparent; color: var(--ink); font: 500 13.5px var(--sans); cursor: pointer; }
.btn:hover { background: var(--ink); color: var(--paper); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.btn.primary:hover { filter: brightness(1.08); }
.designer { height: min(820px, calc(100vh - 150px)); min-height: 560px; --qd-primary: var(--accent); --qd-on-primary: var(--on-accent); --qd-surface: var(--surface); --qd-bg: var(--paper-2); --qd-fg: var(--ink); --qd-muted: var(--muted); --qd-border: var(--line); --qd-radius: 0px; --qd-font: var(--sans); }
.foot { margin-top: 36px; padding-top: 20px; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.foot a { color: var(--ink); text-decoration-color: var(--accent); text-underline-offset: 4px; }
.toast { position: fixed; inset-inline: 0; bottom: 20px; margin: auto; width: fit-content; background: var(--ink); color: var(--paper); padding: 10px 16px; font-size: 13px; }
@media (max-width: 700px) {
  .app { padding: 0 16px 20px; } .nav { margin: 0 -16px; padding: 0 16px; gap: 8px; } .sub, .ver, .link { display: none; }
  .hero { padding-top: 28px; } .designer { height: auto; min-height: 0; }
}
</style>
