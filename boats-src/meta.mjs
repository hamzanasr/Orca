// Writes <title>, meta description, og: and twitter: tags of the Arabic boat pages from data.mjs, so the
// prices shown in Google always match the booking box. build.mjs runs it after every build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOATS } from './data.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXTRACTED = JSON.parse(fs.readFileSync(path.join(ROOT, 'boats-src/extracted.json'), 'utf8'));

// Names as customers search for them. Anything not listed uses extracted.json.
const NAMES = {
  barbaros: 'قارب بارباروسا VIP', mori: 'يخت موري VIP', 'al-jawhari': 'يخت الجوهري', 'qimat-al-fawz': 'قارب قمة الفوز 2025',
  'baby-ambassador': 'بيبي يخت امباسادور 36 قدم', 'baby-orax-40': 'بيبي يخت اوريكس 40 قدم', 'orca-7': 'طراد أوركا 7 الرياضي',
  lazurdi: 'جت بوت لازوردي', 'yamaha-jet': 'جت بوت ياماها', 'seven-1': 'قارب سيفين 1', 'shawq-al-layl': 'قارب شوق الليل',
  tam: 'يخت تام الفاخر', nardo: 'يخت ناردو الفاخر', aqua: 'يخت أكوا الفاخر', atlas: 'يخت أطلس وبس', 'jood-007': 'بيبي يخت جود 007', 'speed-al-jawhari': 'سبيد بوت الجوهري',
};
const MARINA = [['الأمانة', 'مرسى الأمانة لليخوت'], ['البحر الأحمر', 'مرسى البحر الأحمر'], ['الأحلام', 'مرسى الأحلام'], ['اللؤلؤة', 'مرسى اللؤلؤة'], ['جنوب', 'مراسي جنوب جدة']];

const fmt = (n) => Number(n).toLocaleString('en-US');
const people = (n) => (n <= 10 ? `${n} أشخاص` : `${n} شخصاً`);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// Lowest price of a trip as text: "من 1,880 ريال", "11,280 ريال" or "2,000 ريال للساعة".
function price(t) {
  const src = t.pkgs?.length ? { ...t, ...t.pkgs[0], varies: true } : t;
  const plus = t.plus || 0;
  if (t.hourly && t.first) return `${fmt(t.first)} ريال للساعة`;
  if (src.tiers) return `من ${fmt(src.tiers[0][1] + plus)} ريال`;
  if (!src.p) return null;
  if (t.hourly) return t.minH >= 6 ? `${fmt(src.p * t.minH + plus)} ريال` : `${fmt(src.p)} ريال للساعة`;
  return `${src.varies || src.incl || src.w ? 'من ' : ''}${fmt(src.p + plus)} ريال`;
}

export function boatMeta(slug) {
  const b = BOATS[slug], x = EXTRACTED[slug].ar;
  if (slug === 'individual-trips') return {
    title: 'رحلات بياضة وصيد فردية في جدة: المقعد من 250 ريال | أوركا',
    desc: 'احجز مقعدك في رحلة بياضة أو صيد مشتركة من جدة: اقتصادية 250 ريال، VIP بـ 280، وVVIP بـ 320 للشخص. الانطلاق من مرسى البحر الأحمر والحجز عبر واتساب.',
  };
  const name = NAMES[slug] || x.title;
  const get = (re) => b.trips.find((t) => re.test(t.id));
  const out = [];
  const add = (label, t) => { const p = t && price(t); if (p) out.push(`${label} ${p}`); };
  add('بياضة', get(/^bayada/));
  add('أبو طير', get(/^abu-tair/));
  if (!get(/^bayada/)) add('صيد', get(/^fishing/));
  add('خور أبحر', get(/^creek/));
  const marina = (MARINA.find(([k]) => (x.marina || '').includes(k)) || [])[1];
  const cap = b.cap ? `حتى ${people(b.cap)}` : '';
  let title = `تأجير ${name} في جدة${cap ? `: ${cap}` : ''} | أوركا`;
  if (title.length > 62) title = `تأجير ${name} في جدة | أوركا`;
  const build = (parts) => `احجز ${name} في جدة: ${parts.join('، ')}${cap ? `، ${cap}` : ''}${marina ? `. الانطلاق من ${marina}` : ''}. أسعار واضحة وحجز عبر واتساب.`;
  // "خور سعود" is searched on its own; name it when it costs the same as Bayada and still fits.
  const khor = b.trips.find((t) => t.id === 'khor-saud'), bay = get(/^bayada/);
  const same = bay && (bay.name.ar.includes('خور سعود') || (khor && khor.p === bay.p));
  const wide = same ? [out[0].replace('بياضة', 'بياضة أو خور سعود'), ...out.slice(1)] : out;
  const CTA = ' أسعار واضحة وحجز عبر واتساب.';
  const options = [build(wide), build(wide).replace(CTA, ''), build(out), build(out).replace(CTA, '')];
  const desc = options.find((d) => d.length <= 160) || options[3];
  return { title, desc };
}

export function writeMeta(slug) {
  const file = path.join(ROOT, 'Orca/boats', `${slug}.html`);
  const { title, desc } = boatMeta(slug);
  let html = fs.readFileSync(file, 'utf8');
  const set = (re, v) => { html = html.replace(re, (m, a, b) => a + esc(v) + b); };
  set(/(<title>)[^<]*(<\/title>)/, title);
  set(/(<meta name="description" content=")[^"]*(")/, desc);
  set(/(<meta property="og:title" content=")[^"]*(")/, title);
  set(/(<meta property="og:description" content=")[^"]*(")/, desc);
  set(/(<meta name="twitter:title" content=")[^"]*(")/, title);
  set(/(<meta name="twitter:description" content=")[^"]*(")/, desc);
  fs.writeFileSync(file, html);
  return { slug, title, desc };
}
