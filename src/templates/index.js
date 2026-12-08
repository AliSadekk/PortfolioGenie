import { renderTemplate1 } from './template1.js';
import { renderTemplate2 } from './template2.js';
import { renderTemplate3 } from './template3.js';

export const TEMPLATES = [
  {
    id: 'template1',
    name: 'Editorial',
    description: 'Warm paper canvas, serif headings, printed-magazine feel.',
    swatches: ['#F4EFE6', '#1F4D3A', '#C4501B'],
  },
  {
    id: 'template2',
    name: 'Terminal',
    description: 'Dark developer shell, emerald accents, monospace typography.',
    swatches: ['#0B0F14', '#121821', '#34D399'],
  },
  {
    id: 'template3',
    name: 'Minimal Modern',
    description: 'Crisp white layout, bento project cards, indigo accents.',
    swatches: ['#FFFFFF', '#0F172A', '#4F46E5'],
  },
];

const RENDERERS = {
  template1: renderTemplate1,
  template2: renderTemplate2,
  template3: renderTemplate3,
};

export function renderTemplate(data = {}) {
  const renderer = RENDERERS[data.template] || renderTemplate1;
  return renderer(data);
}

export function buildPreviewHtml(files) {
  let html = files['index.html'] || '';
  const css = files['style.css'] || '';
  const js = files['script.js'] || '';

  const safeCss = css.replace(/<\/style/gi, '\\3c /style');
  const safeJs = js.replace(/<\/script/gi, '<\\/script');

  html = html.replace(
    /<link\s+rel="stylesheet"\s+href="\.\/style\.css"\s*\/?>/i,
    () => `<style>\n${safeCss}\n</style>`
  );

  html = html.replace(
    /<script\s+src="\.\/script\.js"(?:\s+defer)?\s*><\/script>/i,
    () => (safeJs.trim() ? `<script>\n${safeJs}\n</script>` : '')
  );

  return html;
}

export function buildSingleHtml(data = {}) {
  return buildPreviewHtml(renderTemplate(data));
}
