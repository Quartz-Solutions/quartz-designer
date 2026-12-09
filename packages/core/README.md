# @quartz-solutions/designer-core

The framework-free engine of [Quartz-Designer](https://github.com/Quartz-Solutions/quartz-designer): template schema, validator,
HTML renderer, editor state with undo, and the drag/resize canvas.

```sh
npm i @quartz-solutions/designer-core
```

Render a template to print-ready HTML on a server (then print it with headless Chrome):

```ts
import { renderDocument, validateTemplate } from '@quartz-solutions/designer-core/render'

if (!validateTemplate(template, { variables: allowed }).valid) throw new Error('bad template')
const html = renderDocument(template, { locale: 'ar', data, resolveAsset, logoUrl })
```

Full documentation: https://github.com/Quartz-Solutions/quartz-designer

MIT © Quartz Solutions
