// English guides: blog-src/en/*.md → Orca/en/blog/. No dependencies.
//   node blog-src/build-en.mjs          build pages, sitemap block, llms.txt block and the /en/ home teaser
//   node blog-src/build-en.mjs --check  validate only
// Prices are checked against boats-src/data.mjs: any SAR amount that is neither a listed price nor in TOTALS fails.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOATS } from '../boats-src/data.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(SRC, '..', 'Orca');
const OUT = path.join(SITE, 'en', 'blog');
const BASE = 'https://bookorca.com';
const PUBLISHED = '2026-12-31';
const UPDATED = '2026-12-31';
const WA = '966568390147';
const ORDER = ['yacht-rental-jeddah-price', 'bayada-island-jeddah', 'jeddah-boat-trip-price', 'obhur-creek-boat-ride', 'fishing-trip-jeddah', 'snorkeling-jeddah', 'yacht-party-jeddah', 'sunset-dinner-cruise-jeddah'];
const FLEET = JSON.parse(fs.readFileSync(path.join(SRC, 'fleet.json'), 'utf8'));

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
const slugify = (s) => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wa = (m) => `https://wa.me/${WA}?text=${encodeURIComponent(m)}`;
const n = (x) => x.toLocaleString('en-US');
const imgUrl = (p) => '/' + p.split('/').map(encodeURIComponent).join('/');
const WA_ICON = fs.readFileSync(path.join(SRC, 'build.mjs'), 'utf8').match(/wa: '(<svg.*?<\/svg>)'/)[1];
const CSS = fs.readFileSync(path.join(SRC, 'blog.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}')
  + '.progress i{transform-origin:left}.crumbs li+li::before{content:"›"}';

// ---------------------------------------------------------------- boats
const boatName = {};
for (const s of Object.keys(FLEET)) {
  const f = path.join(SITE, 'en', 'boats', `${s}.html`);
  if (fs.existsSync(f)) boatName[s] = fs.readFileSync(f, 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, ' ').replace(/[؀-ۿ]+/g, '').replace(/\s+/g, ' ').trim().replace(/(\b\d+)( \1)+$/, '$1');
}
const tripPrice = (t) => (t.tiers ? t.tiers[0][1] : t.p);
function boatPrice(s) {
  if (s === 'individual-trips') return 'From 250 SAR per seat';
  const trips = BOATS[s].trips || [], out = [];
  const creek = trips.find((t) => t.id === 'creek'), bay = trips.find((t) => t.id === 'bayada'), fish = trips.find((t) => /fish/.test(t.id));
  if (creek) out.push(`Creek ${n(creek.first || creek.p)} SAR/hour`);
  if (bay && !bay.hourly && tripPrice(bay)) out.push(`Bayada from ${n(tripPrice(bay))} SAR`);
  if (!out.length && fish) out.push(`Fishing from ${n(tripPrice(fish))} SAR`);
  return out.join(' · ');
}
const boatCards = (slugs) => `<div class="boats">${slugs.map((s) => `<a class="bcard" href="/en/boats/${s}"><div class="ph"><img src="${imgUrl(FLEET[s].img)}" alt="${esc(boatName[s])}" width="800" height="600" loading="lazy" decoding="async"></div><div class="bd"><b>${esc(boatName[s])}</b>${BOATS[s]?.cap ? `<small>Up to ${BOATS[s].cap} guests</small>` : ''}<span class="pr">${esc(boatPrice(s))}</span></div></a>`).join('')}</div>`;

// ---------------------------------------------------------------- parse
function parse(slug) {
  const raw = fs.readFileSync(path.join(SRC, 'en', `${slug}.md`), 'utf8').replace(/\r/g, '');
  const cut = raw.indexOf('\n\n');
  const a = { slug, raw };
  for (const l of raw.slice(0, cut).split('\n')) { const i = l.indexOf(':'); a[l.slice(0, i)] = l.slice(i + 1).trim(); }
  a.boats = a.boats.split(',').map((s) => s.trim());
  a.kw = a.kw.split(',').map((s) => s.trim());
  a.img = a.image?.includes('@') ? FLEET[a.image.split('/')[1]].img : a.image;
  a.sections = []; a.faq = [];
  let sec = null, q = null;
  for (const block of raw.slice(cut).trim().split(/\n{2,}/)) {
    const lines = block.split('\n');
    if (/^> answer: /.test(block)) { a.answer = block.slice(10); continue; }
    if (/^## /.test(block)) { const t = block.slice(3); sec = { h: t, id: slugify(t), html: '' }; if (t !== 'FAQ') a.sections.push(sec); continue; }
    if (sec.h === 'FAQ') { q = { q: lines[0].slice(4), a: lines.slice(1).join(' ') }; a.faq.push(q); continue; }
    sec.html += render(lines) + '\n';
  }
  a.words = plain(raw.slice(cut)).split(/\s+/).length;
  a.mins = Math.max(3, Math.round(a.words / 200));
  return a;
}
function render(lines) {
  const l0 = lines[0];
  const co = l0.match(/^> (tip|warn|info): (.*)/);
  if (co) return `<aside class="callout ${co[1]}"><div><b>${{ tip: 'Tip', warn: 'Important', info: 'Good to know' }[co[1]]}</b><p>${inline(co[2])}</p></div></aside>`;
  if (l0.startsWith('|')) {
    const row = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
    return `<div class="tbl-wrap" role="region" aria-label="Price table" tabindex="0"><table><thead><tr>${row(l0).map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${lines.slice(2).map((l) => `<tr>${row(l).map((c, i) => (i ? `<td>${inline(c)}</td>` : `<th scope="row">${inline(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  if (/^- /.test(l0)) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
  if (/^\d+\. /.test(l0)) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
  return `<p>${inline(lines.join(' '))}</p>`;
}

// ---------------------------------------------------------------- validate
// Totals worked out in the articles (boat + guests + extras). Recalculate when a price changes.
const TOTALS = new Set([
  1000, 1250, 1260, 960, 900, 760, 700, 1160, 1960, 1020, 1060, 1400, 1760, 2100, 2140, 2940, 4400, 7400, 11100, 19500, 19700, 3600, 1080, 840,
  500, 600, 1580, 1980, 2480, 1780, 360, 120, 320, 213, 176, 180, 177, 189, 123, 75, 30, 1320, 3980, 246, 40, 170, 100, 25, 300, 400,
]);
const listed = new Set();
(function walk(o) { if (typeof o === 'number') listed.add(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); })(BOATS);
[250, 280, 320, 60, 25, 150, 180, 200, 300, 350, 380, 6900].forEach((x) => listed.add(x));
function check(a) {
  const E = [];
  if (a.seo.length > 62) E.push(`seo title ${a.seo.length} chars`);
  if (a.description.length < 110 || a.description.length > 160) E.push(`description ${a.description.length} chars`);
  if (a.words < 600) E.push(`${a.words} words`);
  if (a.faq.length < 4) E.push('needs 4 FAQs');
  if (!a.answer) E.push('missing answer');
  if (/[؀-ۿ—]/.test(a.raw)) E.push('Arabic text or em dash');
  for (const [, u] of a.raw.matchAll(/\]\((\/[^)#]*)/g)) {
    const f = path.join(SITE, u.endsWith('/') ? u + 'index.html' : u + '.html');
    if (!(u.startsWith('/en/blog/') && ORDER.includes(u.slice(9))) && !fs.existsSync(f)) E.push(`broken link ${u}`);
  }
  for (const s of a.boats) if (!boatName[s]) E.push(`unknown boat ${s}`);
  const nums = new Set([...a.raw.matchAll(/(\d{1,2},\d{3}|\d+)(?= SAR| to \d[\d,]* SAR)/g), ...a.raw.matchAll(/(?<=\| |: |to )(\d{1,2},\d{3})/g)].map((m) => +m[1].replace(',', '')));
  for (const x of nums) if (!listed.has(x) && !TOTALS.has(x)) E.push(`unlisted price ${x}`);
  return E;
}

// ---------------------------------------------------------------- pages
const ORG = { '@type': ['LocalBusiness', 'TravelAgency'], '@id': `${BASE}/#org`, name: 'ORCA Marine Trips', alternateName: ['أوركا للرحلات البحرية', 'bookorca'], url: `${BASE}/en/`, logo: `${BASE}/images/logo.png`, image: `${BASE}/images/og-image.jpg`, telephone: '+966531403454', address: { '@type': 'PostalAddress', addressLocality: 'Jeddah', addressRegion: 'Makkah Province', addressCountry: 'SA' }, areaServed: { '@type': 'City', name: 'Jeddah' } };
const NAV = [['/en/', 'Home'], ['/en/#packages', 'Fleet'], ['/en/#calculator', 'Prices'], ['/en/blog/', 'Guides'], ['/en/#contact', 'Contact']];
const MENU_JS = "(function(){var b=document.querySelector('.menu-btn'),n=document.querySelector('.mnav');b.addEventListener('click',function(){b.setAttribute('aria-expanded',String(n.classList.toggle('open')))});var p=document.querySelector('.progress i'),m=document.querySelector('.prose');if(p&&m)addEventListener('scroll',function(){var s=m.offsetTop-100,h=m.offsetHeight-innerHeight*.6;p.style.transform='scaleX('+Math.min(1,Math.max(0,(scrollY-s)/Math.max(1,h)))+')'},{passive:true})})()";
const LOGO = '<img src="/images/logo.webp" alt="" width="84" height="84"><span><b>ORCA</b><small>Boat trips in Jeddah</small></span>';

function page({ title, desc, url, image, type, extra = '', schema, body, msg }) {
  const w = esc(wa(msg));
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="theme-color" content="#0B2545">
<meta property="og:type" content="${type}">
<meta property="og:locale" content="en_US">
<meta property="og:site_name" content="ORCA Marine Trips">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">
${extra}<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="preload" href="/font/plex-latin-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/font/plex-latin-400.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
<script src="/track.js?v=1" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="hdr">
  <div class="container">
    <a class="logo" href="/en/" aria-label="ORCA home page">${LOGO}</a>
    <nav class="nav" aria-label="Main menu">${NAV.map(([h, l]) => `<a href="${h}"${h === '/en/blog/' ? ' aria-current="page"' : ''}>${l}</a>`).join('')}<a href="/blog/" lang="ar" hreflang="ar">العربية</a></nav>
    <div class="hdr-cta">
      <a class="btn btn-wa btn-sm" href="${w}" target="_blank" rel="noopener" aria-label="Book on WhatsApp">${WA_ICON}<span>Book now</span></a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="Open menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </div>
  </div>
  <nav class="mnav" id="mnav" aria-label="Mobile menu">${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}<a href="/blog/" lang="ar" hreflang="ar">العربية</a></nav>
</header>
${body}
<footer class="ftr">
  <div class="container">
    <div class="ftr-grid">
      <div><a class="logo" href="/en/">${LOGO.replace('<img', '<img loading="lazy"')}</a><p>ORCA books private yachts and boats in Jeddah on the Red Sea: Bayada and Abu Tair trips, Obhur creek cruises, fishing and celebrations.</p></div>
      <div><h2>Guides</h2><ul>${articles.slice(0, 5).map((a) => `<li><a href="/en/blog/${a.slug}">${esc(a.title.split(':')[0])}</a></li>`).join('')}</ul></div>
      <div><h2>Booking</h2><ul><li><a href="https://wa.me/${WA}" target="_blank" rel="noopener">WhatsApp: 056 839 0147</a></li><li><a href="tel:0531403454">Call: 053 140 3454</a></li><li><a href="/en/#calculator">Price calculator</a></li><li><a href="/en/terms">Booking terms</a></li></ul></div>
    </div>
    <p class="ftr-bottom">&copy; 2026 ORCA Yacht &amp; Boat Rental Jeddah. All rights reserved.</p>
  </div>
</footer>
<script>${MENU_JS}</script>
</body>
</html>
`;
}
const card = (a) => `<article class="card"><div class="ph"><img src="${imgUrl(a.img)}" alt="" width="800" height="600" loading="lazy" decoding="async"></div><div class="bd"><h3><a href="/en/blog/${a.slug}">${esc(a.title)}</a></h3><p>${esc(a.description)}</p><div class="cm"><span>${a.mins} min read</span></div></div></article>`;
const band = (msg, h) => `<section class="band" aria-labelledby="h-band"><div class="container"><div><h2 id="h-band">${h}</h2><p>Send your date, group size and destination. The team replies on WhatsApp with the boats that fit and one clear price.</p></div><div class="w-row"><a class="btn btn-wa" href="${esc(wa(msg))}" target="_blank" rel="noopener">${WA_ICON}<span>Ask on WhatsApp</span></a><a class="btn btn-ghost" href="/en/#packages">See the fleet</a></div></div></section>`;

function article(a) {
  const url = `${BASE}/en/blog/${a.slug}`;
  const toc = a.sections.map((s) => `<li><a href="#${s.id}">${esc(s.h)}</a></li>`).join('') + '<li><a href="#faq">FAQ</a></li>';
  const related = articles.filter((x) => x.slug !== a.slug);
  const at = articles.indexOf(a);
  const next = [...related.slice(at), ...related.slice(0, at)].slice(0, 3);
  const w = esc(wa(a.wa));
  const schema = { '@context': 'https://schema.org', '@graph': [ORG,
    { '@type': 'BlogPosting', '@id': `${url}#article`, headline: a.title, description: a.description, image: [BASE + imgUrl(a.img)], datePublished: PUBLISHED, dateModified: UPDATED, inLanguage: 'en', wordCount: a.words, keywords: a.kw.join(', '), author: { '@type': 'Organization', name: 'ORCA Marine Trips', url: `${BASE}/en/` }, publisher: { '@id': `${BASE}/#org` }, mainEntityOfPage: url },
    { '@type': 'BreadcrumbList', itemListElement: [['Home', `${BASE}/en/`], ['Guides', `${BASE}/en/blog/`], [a.title, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: plain(f.a) } })) }] };
  return page({ title: a.seo, desc: a.description, url, image: BASE + imgUrl(a.img), type: 'article', msg: a.wa, schema,
    extra: `<meta property="article:published_time" content="${PUBLISHED}">\n<meta property="article:modified_time" content="${UPDATED}">\n`,
    body: `<div class="progress" aria-hidden="true"><i></i></div>
<main id="main">
  <div class="a-hero"><div class="container">
    <ol class="crumbs" aria-label="Breadcrumb"><li><a href="/en/">Home</a></li><li><a href="/en/blog/">Guides</a></li></ol>
    <h1>${esc(a.title)}</h1>
    <p class="lede">${esc(a.description)}</p>
    <div class="meta"><span>ORCA team</span><span><time datetime="${UPDATED}">Updated 31 December 2026</time></span><span>${a.mins} min read</span></div>
    <figure class="hero-img"><img src="${imgUrl(a.img)}" alt="${esc(boatName[a.image.split('/')[1]])}, one of the boats ORCA rents in Jeddah" width="1200" height="800" fetchpriority="high" decoding="async"></figure>
  </div></div>
  <div class="container a-grid">
    <article class="a-main">
      <details class="toc-m"><summary>In this guide</summary><ol>${toc}</ol></details>
      <section class="answer" aria-labelledby="h-answer"><h2 id="h-answer">Short answer</h2><p>${inline(a.answer)}</p></section>
      <div class="prose">
${a.sections.map((s) => `<section id="${s.id}" aria-labelledby="h-${s.id}"><h2 id="h-${s.id}">${esc(s.h)}</h2>\n${s.html}</section>`).join('\n')}
        <section id="faq" aria-labelledby="h-faq"><h2 id="h-faq">Frequently asked questions</h2><div class="faq">${a.faq.map((f, i) => `<details${i ? '' : ' open'}><summary>${esc(f.q)}</summary><p>${inline(f.a)}</p></details>`).join('')}</div></section>
        <section id="boats" aria-labelledby="h-boats"><h2 id="h-boats">Boats that suit this trip</h2>${boatCards(a.boats)}</section>
      </div>
      <p class="updated">Prices are in Saudi riyals, checked on 31 December 2026, and can change. The final price is confirmed on WhatsApp when you book.</p>
    </article>
    <aside class="a-side" aria-label="Guide tools">
      <nav class="toc" aria-label="In this guide"><h2>In this guide</h2><ol>${toc}</ol></nav>
      <div class="side-card"><h2>Ready to sail?</h2><p>Tell us your date and group size and we will suggest a boat and confirm the price.</p><a class="btn btn-wa" href="${w}" target="_blank" rel="noopener">${WA_ICON}<span>Book on WhatsApp</span></a><a class="btn btn-ghost" href="/en/#calculator">Calculate the cost</a></div>
    </aside>
  </div>
  <section class="related" aria-labelledby="h-rel"><div class="container"><h2 id="h-rel">Read next</h2><div class="cards">${next.map(card).join('')}</div></div></section>
  ${band(a.wa, 'Plan your trip with ORCA')}
</main>
<div class="mbar"><a class="btn btn-wa" href="${w}" target="_blank" rel="noopener">${WA_ICON}<span>Book on WhatsApp</span></a><a class="btn btn-ghost" href="/en/#calculator">Prices</a></div>` });
}

function index() {
  const url = `${BASE}/en/blog/`, msg = 'Hello, I have a question about boat trips in Jeddah';
  const desc = 'Practical guides to yacht rental, Bayada Island, Obhur creek, fishing, snorkeling and yacht parties in Jeddah, with current prices from the ORCA team.';
  return page({ title: 'Jeddah Boat Trip Guides: Prices, Islands, Fishing | ORCA', desc, url, image: `${BASE}/images/og-image.jpg`, type: 'website', msg,
    schema: { '@context': 'https://schema.org', '@graph': [ORG, { '@type': 'CollectionPage', '@id': `${url}#page`, url, name: 'Jeddah boat trip guides', inLanguage: 'en', mainEntity: { '@type': 'ItemList', itemListElement: articles.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: url + a.slug, name: a.title })) } }] },
    body: `<main id="main">
  <section class="b-hero" aria-labelledby="h-blog"><div class="container"><ol class="crumbs" aria-label="Breadcrumb"><li><a href="/en/">Home</a></li><li>Guides</li></ol><h1 id="h-blog">Boat trips in Jeddah: guides and prices</h1><p>${desc}</p></div></section>
  <section class="b-sec" aria-labelledby="h-list"><div class="container"><h2 id="h-list">All guides</h2><div class="cards">${articles.map(card).join('')}</div></div></section>
  ${band(msg, 'Have a question?')}
</main>` });
}

// ---------------------------------------------------------------- main
const articles = ORDER.map(parse);
let bad = 0;
for (const a of articles) { const E = check(a); if (E.length) bad++; console.log(`${E.length ? '✗' : '✓'} ${a.slug} ${a.words} words${E.map((e) => '\n   ERROR ' + e).join('')}`); }
if (bad) process.exit(1);
if (process.argv[2] !== '--check') {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const a of articles) fs.writeFileSync(path.join(OUT, `${a.slug}.html`), article(a));
  fs.writeFileSync(path.join(OUT, 'index.html'), index());
  const put = (file, start, end, block, before) => {
    const p = path.join(SITE, file);
    const t = fs.readFileSync(p, 'utf8');
    const i = t.indexOf(start), j = t.indexOf(end);
    const out = i >= 0 ? t.slice(0, i) + block + t.slice(j + end.length) : t.replace(before, () => block + '\n' + before);
    if (!out.includes(start)) throw new Error(`no insertion point in ${file}`);
    fs.writeFileSync(p, out);
  };
  put('sitemap.xml', '<!-- EN-BLOG:START -->', '<!-- EN-BLOG:END -->', `<!-- EN-BLOG:START -->\n${['', ...ORDER].map((s) => `  <url>\n    <loc>${BASE}/en/blog/${s}</loc>\n    <lastmod>${UPDATED}</lastmod>\n    <priority>${s ? '0.7' : '0.8'}</priority>\n  </url>`).join('\n')}\n  <!-- EN-BLOG:END -->`, '</urlset>');
  put('llms.txt', '<!-- EN-BLOG:START -->', '<!-- EN-BLOG:END -->', `<!-- EN-BLOG:START -->\n## English guides\n${articles.map((a) => `- [${a.title}](${BASE}/en/blog/${a.slug}): ${plain(a.answer)}`).join('\n')}\n<!-- EN-BLOG:END -->\n`, '<!-- BLOG:START -->');
  put('en/index.html', '<!-- EN-GUIDES:START -->', '<!-- EN-GUIDES:END -->', `<!-- EN-GUIDES:START -->
    <section id="guides" class="guides-section">
        <style>
            .guides-section{padding:70px 0;background:var(--off-white)}
            .guides-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
            .guide-card{display:flex;gap:14px;align-items:center;background:var(--white);border:1px solid var(--gray-100);border-radius:var(--radius-md);padding:12px;color:var(--navy)}
            .guide-card:hover{box-shadow:var(--shadow-md)}
            .guide-card img{width:84px;height:84px;border-radius:12px;object-fit:cover;flex:none}
            .guide-card b{display:block;line-height:1.5;font-size:.98rem}
            .guide-card small{color:var(--gray-600);font-size:.82rem}
            .guides-more{text-align:center;margin-top:24px}
        </style>
        <div class="container">
            <div class="section-title">
                <span class="sub-title">Guides</span>
                <h2>Plan your boat trip in Jeddah</h2>
                <div class="title-underline"></div>
            </div>
            <div class="guides-grid">
${articles.slice(0, 6).map((a) => `                <a class="guide-card" href="/en/blog/${a.slug}"><img src="${imgUrl(a.img)}" alt="" width="84" height="84" loading="lazy" decoding="async"><span><b>${esc(a.title.split(':')[0])}</b><small>${a.mins} min read</small></span></a>`).join('\n')}
            </div>
            <div class="guides-more"><a href="/en/blog/" class="btn btn-primary">See all guides</a></div>
        </div>
    </section>
    <!-- EN-GUIDES:END -->`, '    <!-- FAQ (visible Q&A');
  console.log(`Built ${articles.length} English guides into Orca/en/blog`);
}
