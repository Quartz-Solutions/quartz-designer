# Quartz-Designer

A drag-and-drop designer for printable layouts — certificates first, event passes and badges next.
Arabic and English (right-to-left included), sizes in millimetres, one JSON format,
and the same HTML renderer for the editor and the PDF.

Works in any framework, or none.

<p align="center"><img src="docs/quartz-designer-demo.webp" alt="Quartz-Designer: example gallery, drag-and-drop editor, variables with sample data, Arabic layout and eight ready designs" width="960"></p>

| Package | What it is |
|---|---|
| `@quartz-solutions/designer-core` | Framework-free engine: template schema, validator, HTML renderer, editor state with undo, and the canvas (drag, resize, rotate, snap via [Moveable](https://github.com/daybrush/moveable)). `@quartz-solutions/designer-core/render` is the server-safe part (no DOM editor). |
| `@quartz-solutions/designer-element` | `<quartz-designer>` web component with the full editor UI. |
| `@quartz-solutions/designer-vue` | `<QuartzDesigner v-model="template" />` for Vue 3. |

## Use it

Plain HTML / any framework:

```html
<script type="module">
  import '@quartz-solutions/designer-element/define'
  const d = document.querySelector('quartz-designer')
  d.template = myTemplate
  d.addEventListener('qd-change', (e) => save(e.detail))
</script>
<quartz-designer ui-locale="ar"></quartz-designer>
```

Vue 3:

```vue
<QuartzDesigner v-model="template" v-model:locale="locale" ui-locale="en"
  :assets="assets" :upload-asset="upload" :logo-url="logo" />
```

Headless (build your own panels):

```ts
import { QuartzEditor, QuartzCanvas } from '@quartz-solutions/designer-core'
const editor = new QuartzEditor(template)
new QuartzCanvas(document.getElementById('page')!, editor)
editor.on('change', save)
```

PDF on a server: render the final HTML and print it with headless Chrome
(Gotenberg, Puppeteer, Browsershot). Embed fonts with `css`.

```ts
import { renderDocument, validateTemplate } from '@quartz-solutions/designer-core/render'
if (!validateTemplate(template, { variables: allowed }).valid) throw new Error('bad template')
const html = renderDocument(template, { locale: 'ar', data, resolveAsset, logoUrl, css: fontFaces })
```

## Template

Lengths in millimetres; text per language; `{{variables}}` filled at render time;
images by asset id, resolved by the host. Elements: text, image, logo, signature,
qr, shape. See `packages/core/src/types.ts`.

Everything the renderer writes is escaped, and style values are reduced to safe
colours, numbers and keywords, so a template from a file cannot inject markup.
Still validate untrusted templates on the server.

The default look follows the Quartz brand (ochre on paper, square corners).
Theme with CSS variables on the element: `--qd-primary`, `--qd-bg`, `--qd-surface`,
`--qd-fg`, `--qd-muted`, `--qd-border`, `--qd-danger`, `--qd-radius`, `--qd-control-radius`, `--qd-font`, `--qd-mono`;
`theme="dark|light"` or follow the system.

## Develop

```sh
pnpm install
pnpm dev        # demo on http://localhost:5194 (plain HTML and Vue pages)
pnpm test
pnpm typecheck
pnpm build
```

## Licence

MIT © Quartz Solutions
