#!/usr/bin/env node
// One-time snapshot of the facts the new boat-page layout reuses from the old pages:
// title, badge, short description, marina and photo list, for AR and EN.
// Writes boats-src/extracted.json. build.mjs reads it, so the pages can be rebuilt any time.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(SRC, '..', 'Orca');
const strip = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

const out = {};
for (const lang of ['ar', 'en']) {
  const dir = path.join(SITE, lang === 'ar' ? 'boats' : 'en/boats');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.html'))) {
    const slug = file.replace(/\.html$/, '');
    const html = fs.readFileSync(path.join(dir, file), 'utf8');
    if (html.includes('<!-- BP:START -->')) throw new Error(`${lang}/${file} is already converted; extracted.json must come from the old pages`);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const title = strip(main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]);
    const badge = strip((main.match(/package-badge[^>]*>([\s\S]*?)<\/span>/) || [, ''])[1]);
    const desc = strip((main.match(/detail-desc[^>]*>([\s\S]*?)<\/p>/) || [, ''])[1]);
    const images = [...main.matchAll(/<img class="slide[^"]*"([^>]*)>/g)].map((m) => {
      const a = m[1];
      // some pages carry a placeholder data-src before the real one: take the first real image path
      const cands = [...a.matchAll(/(?:data-src| src)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:'));
      const src = cands[0];
      return { src: src.replace(/^\.\.\/(\.\.\/)?/, ''), alt: strip((a.match(/alt="([^"]*)"/) || [, ''])[1]) };
    });
    const marinaLi = [...main.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => strip(m[1])).find((t) => /مرسى الانطلاق|Departure Marina|Departure marina/i.test(t));
    const marina = marinaLi ? marinaLi.replace(/^.*?(مرسى الانطلاق|Departure Marina)\s*:\s*/i, '').replace(/\.$/, '') : '';
    out[slug] ??= {};
    out[slug][lang] = { title, badge, desc, marina, images };
  }
}
fs.writeFileSync(path.join(SRC, 'extracted.json'), JSON.stringify(out, null, 1) + '\n');
console.log('extracted', Object.keys(out).length, 'boats');
