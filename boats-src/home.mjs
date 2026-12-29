#!/usr/bin/env node
// Home page boat cards (Orca/index.html and Orca/en/index.html):
//   - first photo of each card -> the square cover made by boats-src/cards.py (images/cards/<slug>.webp)
//   - a price line under the boat name: creek (pleasure) cruises per hour, otherwise the starting price
//   - links home-cards.css (the wavesapp-style grid)
//   node boats-src/home.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOATS } from './data.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(SRC, '..', 'Orca');
const CSS_V = 1; // bump after editing Orca/home-cards.css
const CARD_V = { 'fares-777': 2 }; // covers are cached for 30 days: bump a boat's number after replacing its cover
const fmt = (n) => Number(n).toLocaleString('en-US');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TXT = {
  ar: { from: 'ابتداء من', cur: 'ر.س', hour: 'للساعة', person: 'للشخص', creek: 'نزهة الخور', onRequest: 'السعر عند الطلب' },
  en: { from: 'From', cur: 'SAR', hour: 'per hour', person: 'per guest', creek: 'creek cruise', onRequest: 'Price on request' },
};

function tripFrom(trip) {
  const opts = trip.pkgs || [trip];
  const vals = opts.map((o) => {
    if (o.quote || trip.quote) return null;
    if (o.tiers) return o.tiers[0][1] + (trip.plus || 0);
    if (o.hourly || trip.hourly) return null;
    return o.p + (trip.plus || 0);
  }).filter((v) => v != null);
  return vals.length ? Math.min(...vals) : null;
}

function priceLine(slug, lang) {
  const t = TXT[lang];
  const boat = BOATS[slug];
  const creek = boat.trips.find((tr) => tr.group === 'creek');
  if (creek) {
    const hr = creek.first ?? creek.p;
    return `<p class="card-price-line"><span class="cpl-from">${t.from}</span> <strong>${fmt(hr)} ${t.cur}</strong> <span class="cpl-unit">/ ${t.hour}</span> <span class="cpl-tag">${t.creek}</span></p>`;
  }
  // No creek cruise: hourly yachts show their hourly rate, others their cheapest trip.
  const hourly = boat.trips.find((tr) => tr.hourly && !tr.quote);
  if (hourly) return `<p class="card-price-line"><span class="cpl-from">${t.from}</span> <strong>${fmt(hourly.p)} ${t.cur}</strong> <span class="cpl-unit">/ ${t.hour}</span></p>`;
  const vals = boat.trips.map(tripFrom).filter((v) => v != null);
  if (!vals.length) return `<p class="card-price-line"><strong>${t.onRequest}</strong></p>`;
  const per = boat.seats ? ` <span class="cpl-unit">/ ${t.person}</span>` : '';
  const cheapest = boat.trips.find((tr) => tripFrom(tr) === Math.min(...vals));
  return `<p class="card-price-line"><span class="cpl-from">${t.from}</span> <strong>${fmt(Math.min(...vals))} ${t.cur}</strong>${per} <span class="cpl-tag">${esc(cheapest.name[lang])}</span></p>`;
}

for (const [lang, file, up] of [['ar', 'index.html', ''], ['en', 'en/index.html', '../']]) {
  const p = path.join(SITE, file);
  let html = fs.readFileSync(p, 'utf8');
  let n = 0;
  html = html.replace(/(<div class="package-card [^"]*" id="[^"]*">)([\s\S]*?)(?=<div class="package-card |<\/section>)/g, (all, open, body) => {
    const slug = (body.match(/href="(?:\.\.\/)?boats\/([^"#?]+)"/) || [])[1];
    if (!slug || !BOATS[slug]) return all;
    if (!fs.existsSync(path.join(SITE, 'images/cards', slug + '.webp'))) throw new Error('no square cover for ' + slug + ': run boats-src/cards.py');
    n++;
    // 1. square cover as the first slide (keep the original path in data-orig)
    body = body.replace(/<img class="slide active" ([^>]*?)src="([^"]+)"([^>]*)>/, (m, a, src, b) => {
      const orig = src.includes('images/cards/') ? (m.match(/data-orig="([^"]+)"/) || [])[1] : src.replace(/^(\.\.\/)+/, '');
      let rest = (a + b).replace(/\s*data-orig="[^"]*"/, '').replace(/\s*style="[^"]*"/, '').replace(/width="\d+"/, 'width="800"').replace(/height="\d+"/, 'height="800"');
      return `<img class="slide active" src="${up}images/cards/${slug}.webp${CARD_V[slug] ? '?v=' + CARD_V[slug] : ''}" data-orig="${orig}" ${rest.trim()}>`;
    });
    // 2. price line right after the name row
    body = body.replace(/\s*<!-- BP:PRICE -->[\s\S]*?<!-- \/BP:PRICE -->/, '');
    body = body.replace(/(<div class="card-header-row">[\s\S]*?<\/div>)/, `$1\n                            <!-- BP:PRICE -->${priceLine(slug, lang)}<!-- /BP:PRICE -->`);
    return open + body;
  });
  html = html.replace(/\s*<link rel="stylesheet" href="(\.\.\/)?home-cards\.css\?v=\d+">/g, '');
  html = html.replace('</head>', `    <link rel="stylesheet" href="${up}home-cards.css?v=${CSS_V}">\n</head>`);
  fs.writeFileSync(p, html);
  console.log(`${file}: ${n} cards`);
}
