import { readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';
const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const write = (file, content) => writeFileSync(new URL('../' + file, import.meta.url), content);
const app = read('App.tsx');
const engine = read('engine.ts');
const template = read('index.react.html');
const body = app.match(/return\s*\(\s*<>\s*([\s\S]*?)\s*<\/>\s*\);\s*}/)?.[1];
if (!body || /[{}]/.test(body)) throw new Error('Pages generator requires static JSX; update generator for dynamic React UI.');
const voids = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
const markup = body.replace(/\bclassName=/g, 'class=').replace(/\bhtmlFor=/g, 'for=')
  .replace(/<([A-Za-z][\w:-]*)([^<>]*?)\s*\/>/g, (_, tag, attrs) => '<' + tag + attrs.trimEnd() + '>' + (voids.has(tag) ? '' : '</' + tag + '>'));
if (!engine.includes('export function initGame(): void {')) throw new Error('Unexpected engine entry point');
const browser = engine.replace('export function initGame(): void {', 'function initGame() {') + '\ninitGame();\n';
new Script(browser);
const html = template.replace('<div id="root"></div>', '<div id="root">\n      <!-- pages-ui:start -->\n      ' + markup + '\n      <!-- pages-ui:end -->\n    </div>')
  .replace('src="./main.tsx"', 'src="./engine.browser.js"');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
const required = [...engine.matchAll(/\$\('#([A-Za-z][\w-]*)'\)/g)].map(m => m[1]);
if (new Set(ids).size !== ids.length || required.some(id => !ids.includes(id))) throw new Error('Missing or duplicated UI ids');
write('engine.browser.js', browser);
// Rebuild the standalone recovery entry using the same game code.
const recoveryTemplate = read('scripts/recovery-bootstrap.html');
if (/<\/script/i.test(browser)) throw new Error('Unsafe inline script');
const standalone = html.replace('./style.css','./style.css?v=ui38-recovery').replace('<script type="module" src="./engine.browser.js"></script>', () => recoveryTemplate.replace('/* ENGINE_BROWSER */', () => browser));
write('index.html', standalone);
write('avvio.html', standalone);
console.log('Pages build generated with ' + ids.length + ' unique UI ids.');
