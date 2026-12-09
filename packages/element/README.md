# @quartz-solutions/designer-element

The `<quartz-designer>` web component from [Quartz-Designer](https://github.com/Quartz-Solutions/quartz-designer). Works in any
framework (React, Angular, Svelte) or plain HTML.

![Quartz-Designer](https://raw.githubusercontent.com/Quartz-Solutions/quartz-designer/main/docs/quartz-designer-demo.webp)

```sh
npm i @quartz-solutions/designer-element
```

```html
<script type="module">
  import '@quartz-solutions/designer-element/define'
  const d = document.querySelector('quartz-designer')
  d.addEventListener('qd-change', (e) => save(e.detail))
</script>
<quartz-designer ui-locale="ar" style="height: 720px"></quartz-designer>
```

Full documentation: https://github.com/Quartz-Solutions/quartz-designer

MIT © Quartz Solutions
