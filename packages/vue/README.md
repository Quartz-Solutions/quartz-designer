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
