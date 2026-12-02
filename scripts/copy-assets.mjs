import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
mkdirSync(dist, { recursive: true });
for (const name of readdirSync(root)) {
  if (/\.(jpg|png|wav|svg|webmanifest)$/.test(name) || ['sw.js','style.css','engine.browser.js','avvio.html'].includes(name)) {
    copyFileSync(new URL(name, root), new URL(name, dist));
  }
}
