# @quartz-solutions/designer-vue

Vue 3 component for [Quartz-Designer](https://github.com/Quartz-Solutions/quartz-designer): a drag-and-drop designer for printable
layouts (certificates, passes, receipts, labels), in English and Arabic, sizes in millimetres.

![Quartz-Designer](https://raw.githubusercontent.com/Quartz-Solutions/quartz-designer/main/docs/quartz-designer-demo.webp)

```sh
npm i @quartz-solutions/designer-vue
```

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { QuartzDesigner, createTemplate } from '@quartz-solutions/designer-vue'

const template = ref(createTemplate({ kind: 'certificate' }))
</script>

<template>
  <QuartzDesigner v-model="template" ui-locale="en" style="height: 720px" />
</template>
```

Props: `modelValue`, `locale`, `uiLocale`, `variables`, `sample`, `assets`, `uploadAsset`,
`logoUrl`, `fonts`, `labels`, `theme`. Events: `update:modelValue`, `update:locale`, `select`.

Full documentation: https://github.com/Quartz-Solutions/quartz-designer

MIT © Quartz Solutions

## Headless: your own panels

Keep your app's look by drawing the toolbar, layers and properties yourself. `useDesigner()` gives the editor as Vue state; `<QuartzCanvasView>` draws only the page.

```vue
<script setup lang="ts">
import { createTemplate, QuartzCanvasView, useDesigner } from '@quartz-solutions/designer-vue'

const d = useDesigner(createTemplate())
</script>

<template>
  <MyToolbar @add="(type) => d.editor.add(type)" :can-undo="d.canUndo.value" @undo="d.editor.undo()" />
  <QuartzCanvasView :editor="d.editor" :rotation-step="90" />
  <MyProperties v-if="d.selected.value" :element="d.selected.value" @change="(p) => d.editor.update(d.selectedId.value!, p)" />
</template>
```

`rotationStep` snaps rotation (90 for PDF engines that only turn in quarter turns; 0 turns rotating off).
