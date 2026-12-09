import { css } from 'lit'

/**
 * Themed with CSS custom properties, set them on the element or any parent:
 * --qd-primary, --qd-on-primary, --qd-bg, --qd-surface, --qd-fg, --qd-muted,
 * --qd-border, --qd-danger, --qd-radius, --qd-font, --qd-stage.
 * Parts: toolbar, canvas.
 */
export const styles = css`
  :host {
    --_primary: var(--qd-primary, #16787f);
    --_on-primary: var(--qd-on-primary, #ffffff);
    --_bg: var(--qd-bg, #f6f7fb);
    --_surface: var(--qd-surface, #ffffff);
    --_fg: var(--qd-fg, #2f2b3d);
    --_muted: var(--qd-muted, #6d6b77);
    --_border: var(--qd-border, #e3e3ea);
    --_danger: var(--qd-danger, #e5484d);
    --_radius: var(--qd-radius, 8px);
    --_stage: var(--qd-stage, var(--_bg));
    display: block;
    height: 640px;
    min-height: 420px;
    color: var(--_fg);
    font: 13px/1.4 var(--qd-font, Inter, system-ui, -apple-system, 'Segoe UI', sans-serif);
    background: var(--_surface);
    border: 1px solid var(--_border);
    border-radius: var(--_radius);
    overflow: hidden;
  }
  @media (prefers-color-scheme: dark) {
    :host(:not([theme='light'])) {
      --_bg: var(--qd-bg, #1e1f2b);
      --_surface: var(--qd-surface, #282a39);
      --_fg: var(--qd-fg, #e4e4ee);
      --_muted: var(--qd-muted, #a3a3b5);
      --_border: var(--qd-border, #3a3c4e);
    }
  }
  :host([theme='dark']) {
    --_bg: var(--qd-bg, #1e1f2b);
    --_surface: var(--qd-surface, #282a39);
    --_fg: var(--qd-fg, #e4e4ee);
    --_muted: var(--qd-muted, #a3a3b5);
    --_border: var(--qd-border, #3a3c4e);
  }
  * { box-sizing: border-box; }
  .root { display: grid; grid-template-rows: auto 1fr; height: 100%; position: relative; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 8px 10px; border-bottom: 1px solid var(--_border); }
  .group { display: flex; flex-wrap: wrap; gap: 4px; }
  .grow { flex: 1; }
  .body { display: grid; grid-template-columns: 210px minmax(0, 1fr) 270px; min-height: 0; }
  .panel { padding: 10px; overflow: auto; min-height: 0; }
  .layers-panel { border-inline-end: 1px solid var(--_border); }
  .props-panel { border-inline-start: 1px solid var(--_border); }
  .canvas { position: relative; min-width: 0; min-height: 0; background: var(--_stage); }
  .ph { font-size: 11px; font-weight: 600; letter-spacing: .4px; text-transform: uppercase; color: var(--_muted); margin: 2px 0 8px; }
  .muted, .hint { color: var(--_muted); font-size: 12px; margin: 4px 0 8px; }
  button { font: inherit; color: inherit; cursor: pointer; }
  button:disabled { opacity: .45; cursor: default; }
  button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid var(--_primary); outline-offset: 1px; }
  .btn { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px; border: 1px solid var(--_border); border-radius: 6px; background: var(--_surface); white-space: nowrap; }
  .btn:hover:not(:disabled) { border-color: var(--_primary); color: var(--_primary); }
  .group .btn { cursor: grab; }
  .group .btn:active { cursor: grabbing; }
  .btn.block { width: 100%; justify-content: center; margin-top: 10px; }
  .btn.danger { color: var(--_danger); border-color: var(--_danger); }
  .icon { display: inline-grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: 6px; background: transparent; color: var(--_muted); }
  .icon:hover:not(:disabled) { background: var(--_bg); color: var(--_fg); }
  .icon.sm { width: 26px; height: 26px; }
  .icon.danger { color: var(--_danger); }
  .seg { display: inline-flex; border: 1px solid var(--_border); border-radius: 6px; overflow: hidden; }
  .seg button { border: 0; background: transparent; padding: 0 10px; height: 30px; display: inline-flex; align-items: center; }
  .seg button.on { background: var(--_primary); color: var(--_on-primary); }
  .layers { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .layers li { display: flex; align-items: center; border-radius: 6px; }
  .layers li.on { background: color-mix(in srgb, var(--_primary) 14%, transparent); color: var(--_primary); }
  .layer { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; border: 0; background: transparent; padding: 6px; text-align: start; }
  .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .field { display: grid; gap: 4px; margin-bottom: 10px; }
  .field > span:first-child { font-size: 12px; color: var(--_muted); }
  input[type='text'], input[type='number'], select, textarea { width: 100%; min-height: 32px; padding: 5px 8px; border: 1px solid var(--_border); border-radius: 6px; background: var(--_surface); color: var(--_fg); font: inherit; }
  textarea { resize: vertical; }
  .colour { display: flex; gap: 6px; }
  .colour input[type='color'] { width: 36px; height: 32px; padding: 2px; border: 1px solid var(--_border); border-radius: 6px; background: var(--_surface); }
  .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .row-btns { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }
  .chips { display: flex; flex-wrap: wrap; gap: 4px; }
  .chip { border: 1px dashed var(--_primary); color: var(--_primary); background: color-mix(in srgb, var(--_primary) 10%, transparent); border-radius: 4px; padding: 2px 6px; font-size: 11px; }
  .check { display: flex; gap: 8px; align-items: flex-start; font-size: 12px; margin-top: 6px; }
  .sep { height: 1px; background: var(--_border); margin: 6px 0 12px; }
  .toast { position: absolute; inset-inline: 0; bottom: 12px; margin: auto; width: fit-content; max-width: 90%; background: var(--_danger); color: #fff; padding: 8px 12px; border-radius: 6px; cursor: pointer; }
  @media (max-width: 900px) {
    :host { height: auto; }
    /* A host that fixes the height still scrolls to every panel. */
    .root { display: block; height: 100%; overflow: auto; }
    .body { grid-template-columns: 1fr; }
    .canvas { height: 60vh; min-height: 320px; order: 1; }
    .props-panel { order: 2; border-inline-start: 0; border-top: 1px solid var(--_border); }
    .layers-panel { order: 3; border-inline-end: 0; border-top: 1px solid var(--_border); }
    .lbl { display: none; }
  }
`
