#!/usr/bin/env node
// Rebuilds the top of every boat page (Orca/boats/*.html and Orca/en/boats/*.html):
// photo gallery, spec tiles, amenities, and a booking box that adds up trip, guests and add-ons.
//   node boats-src/build.mjs            write all pages
//   node boats-src/build.mjs orca-7     write one boat (AR + EN)
// Data: boats-src/data.mjs (prices, add-ons, amenities) and boats-src/extracted.json (titles, photos).
// The first run moves each page's old content (description, full price list, extra sections) into a
// collapsed "full details" block; later runs only replace what sits between BP:START and BP:END.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOATS, AMENITIES, TILE_AMENITIES, DEFAULT_DEPOSIT } from './data.mjs';
import { writeMeta } from './meta.mjs';
import { sprite, icon } from './icons.mjs';
import { REVIEWS } from './reviews.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(SRC, '..', 'Orca');
const EXTRACTED = JSON.parse(fs.readFileSync(path.join(SRC, 'extracted.json'), 'utf8'));
const ASSET_V = 15; // bump after editing boat-booking.css / boat-booking.js
const WA_NUM = '966568390147';
const PHONE = '0531403454';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n).toLocaleString('en-US');

const L = {
  ar: {
    dir: 'rtl', cur: 'ريال', from: 'يبدأ من', marina: 'نقطة الانطلاق:', marinaTbd: 'يُحدد عند تأكيد الحجز',
    guests: 'الأشخاص', upTo: (n) => `حتى ${n} ${n > 10 ? 'شخصاً' : 'أشخاص'}`, seats: 'مقاعد فردية', seatsSub: 'للأفراد والقروبات',
    captain: 'كابتن', included: 'مشمول', amenities: 'المرافق المتوفرة', showAll: (n) => `عرض الكل (${n})`, choose: 'اختار رحلتك',
    share: 'مشاركة', prev: 'الصورة السابقة', next: 'الصورة التالية', photo: (i) => `الصورة ${i}`, close: 'إغلاق',
    bookTitle: 'احجز رحلتك', s1: 'اختر الرحلة', s2: 'اختر الباقة', s3: 'التفاصيل', s4: 'الإضافات', notesLbl: 'ملاحظات', notesPh: 'اكتب أي ملاحظات أو طلبات خاصة…', optional: 'اختياري',
    day: 'اليوم', weekday: 'وسط الأسبوع', weekend: 'الويكند', date: 'التاريخ', time: 'وقت الانطلاق', hours: 'عدد الساعات', guestsLbl: 'عدد الأشخاص', seatsLbl: 'عدد المقاعد',
    perHour: 'للساعة', perPerson: 'للشخص', onRequest: 'عند الطلب', summary: 'ملخص الحجز', total: 'الإجمالي',
    wa: 'احجز عبر واتساب', call: 'اتصال', fine: 'السعر تقديري ويتأكد معك عبر واتساب قبل الدفع.', pickTrip: 'اختر رحلة لعرض السعر',
    contact: 'بيانات الحجز', name: 'اسم اللي بيحجز', phone: 'رقم الجوال',
    party: {
      title: 'تفاصيل الحفلة', type: 'نوع الحفلة', typePh: 'مثال: عيد ميلاد، تخرج، خطوبة', yes: 'نعم', no: 'لا',
      cake: 'نوع الكيك', cakes: { choc: 'شوكولاتة', van: 'فانيليا', red: 'ريد فيلفيت', other: 'خيار آخر' }, cakeOther: 'اكتب نوع الكيك',
      cakeText: 'كتابة على الكيك', bouquetText: 'كتابة على الباقة', textPh: 'وش تبغى ينكتب؟', bouquet: 'باقة الورد',
      balloon: 'لون البالون', balloonPh: 'مثال: ذهبي وأبيض', flowers: 'إضافة ورود طبيعية في التزيين؟',
      dinner: 'نوع العشاء', burger: 'برجر', special: 'طلب خاص', dinnerPh: 'اكتب طلبك للعشاء', dinnerHint: 'تكلفة الطلب الخاص تحددها الإدارة وتتأكد معك قبل الدفع.',
    },
    more: 'تفاصيل القارب وجدول الأسعار الكامل', fromShort: 'من', hourUnit: 'ساعة',
    reviews: 'تقييمات العملاء', outOf: 'من 5', rated: (r) => `التقييم ${r} من 5`, noReviews: 'لا توجد تقييمات بعد',
    noReviewsSub: 'كن أول من يقيّم رحلته على هذا القارب.', ratedSub: 'تقييم عملاء أوركا لرحلاتهم على هذا القارب.',
    rateBtn: 'شارك تجربتك', rateMsg: (b) => `مرحباً، أبغى أقيّم رحلتي على ${b}:`,
  },
  en: {
    dir: 'ltr', cur: 'SAR', from: 'From', marina: 'Departure:', marinaTbd: 'Confirmed on booking',
    guests: 'Guests', upTo: (n) => `Up to ${n}`, seats: 'Single seats', seatsSub: 'Solo or small groups',
    captain: 'Captain', included: 'Included', amenities: 'Amenities', showAll: (n) => `Show all (${n})`, choose: 'Choose your trip',
    share: 'Share', prev: 'Previous photo', next: 'Next photo', photo: (i) => `Photo ${i}`, close: 'Close',
    bookTitle: 'Book your trip', s1: 'Choose a trip', s2: 'Choose a package', s3: 'Details', s4: 'Add-ons', notesLbl: 'Notes', notesPh: 'Write any notes or special requests…', optional: 'optional',
    day: 'Day', weekday: 'Weekday', weekend: 'Weekend', date: 'Date', time: 'Start time', hours: 'Hours', guestsLbl: 'Guests', seatsLbl: 'Seats',
    perHour: 'per hour', perPerson: 'per guest', onRequest: 'On request', summary: 'Booking summary', total: 'Total',
    wa: 'Book on WhatsApp', call: 'Call', fine: 'Estimated price, confirmed with you on WhatsApp before payment.', pickTrip: 'Choose a trip to see the price',
    contact: 'Your details', name: 'Name on the booking', phone: 'Mobile number',
    party: {
      title: 'Party details', type: 'Type of party', typePh: 'e.g. birthday, graduation, engagement', yes: 'Yes', no: 'No',
      cake: 'Cake flavour', cakes: { choc: 'Chocolate', van: 'Vanilla', red: 'Red velvet', other: 'Other' }, cakeOther: 'Write the cake flavour',
      cakeText: 'Writing on the cake', bouquetText: 'Writing on the bouquet', textPh: 'What should it say?', bouquet: 'Flower bouquet',
      balloon: 'Balloon colour', balloonPh: 'e.g. gold and white', flowers: 'Add natural flowers to the decoration?',
      dinner: 'Dinner', burger: 'Burger', special: 'Special request', dinnerPh: 'Write your dinner request', dinnerHint: 'Management sets the cost of special requests and confirms it with you before payment.',
    },
    more: 'Boat details and full price list', fromShort: 'from', hourUnit: 'hr',
    reviews: 'Guest reviews', outOf: 'out of 5', rated: (r) => `Rated ${r} out of 5`, noReviews: 'No reviews yet',
    noReviewsSub: 'Be the first to rate a trip on this boat.', ratedSub: 'How Orca guests rate their trips on this boat.',
    rateBtn: 'Share your experience', rateMsg: (b) => `Hi, I'd like to review my trip on ${b}:`,
  },
};

// ------------------------------------------------------------------ pricing (same rules as boat-booking.js)
const hasWeekend = (o) => o && (o.w != null || o.wPlus != null || (o.tiers || []).some((t) => t[2] != null));
// Lowest price a trip starts at, on a weekday or (we = true) at the weekend.
function startPrice(trip, we = false) {
  const opts = trip.pkgs ? trip.pkgs : [trip];
  const vals = opts.map((o) => {
    if (o.quote || trip.quote) return null;
    const wPlus = o.wPlus ?? trip.wPlus ?? 0;
    if (o.tiers) return (we ? o.tiers[0][2] ?? o.tiers[0][1] + wPlus : o.tiers[0][1]) + (trip.plus || 0);
    const rate = we ? o.w ?? o.p + wPlus : o.p;
    if (o.hourly || trip.hourly) {
      const minH = o.minH ?? trip.minH ?? 1;
      if (minH < 1) return (o.half ?? trip.half);
      const first = we ? rate : (o.first ?? trip.first ?? rate);
      return first + (minH - 1) * rate + (trip.plus || 0);
    }
    return rate + (trip.plus || 0);
  }).filter((v) => v != null);
  return vals.length ? Math.min(...vals) : null;
}

// ------------------------------------------------------------------ html helpers
function divEnd(html, start) {
  // index just after the </div> that closes the <div ...> opening at `start`
  const re = /<div\b|<\/div>/g;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) return m.index + 6;
  }
  throw new Error('unbalanced div');
}

const WEBP_DIMS = {};
function dims(rel) {
  const clean = decodeURI(rel.split('?')[0]);
  if (WEBP_DIMS[clean]) return WEBP_DIMS[clean];
  let w = 1200, h = 800;
  try {
    const b = fs.readFileSync(path.join(SITE, clean));
    if (b.toString('ascii', 0, 4) === 'RIFF') {
      const kind = b.toString('ascii', 12, 16);
      if (kind === 'VP8X') { w = 1 + b.readUIntLE(24, 3); h = 1 + b.readUIntLE(27, 3); }
      else if (kind === 'VP8 ') { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
      else if (kind === 'VP8L') { const n = b.readUInt32LE(21); w = 1 + (n & 0x3fff); h = 1 + ((n >> 14) & 0x3fff); }
    } else if (b[0] === 0x89) { w = b.readUInt32BE(16); h = b.readUInt32BE(20); }
    else if (b[0] === 0xff) { // JPEG: walk to the SOF marker
      let i = 2;
      while (i < b.length) {
        const marker = b[i + 1], len = b.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) { h = b.readUInt16BE(i + 5); w = b.readUInt16BE(i + 7); break; }
        i += 2 + len;
      }
    }
  } catch { /* missing file: keep defaults */ }
  return (WEBP_DIMS[clean] = { w, h });
}

// ------------------------------------------------------------------ page parts
function titleHtml(title) {
  // "طراد أوركا 7 (Orca 7 Sport Boat)" -> name + second-language name on its own line (avoids RTL/LTR mix-ups)
  const m = title.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (!m || /^(موديل|model)/i.test(m[2])) return esc(title);
  return `${esc(m[1])} <span class="bp-title-alt"><bdi>${esc(m[2])}</bdi></span>`;
}
function gallery(lang, x, up) {
  const t = L[lang];
  const imgs = x.images;
  const first = imgs[0];
  const d = dims(first.src);
  const thumbs = imgs.map((im, i) => `<button type="button" class="bp-thumb${i === 0 ? ' is-active' : ''}" data-i="${i}" data-src="${esc(up + im.src)}" data-alt="${esc(im.alt)}" aria-label="${esc(t.photo(i + 1))}"${i === 0 ? ' aria-current="true"' : ''}><img src="${esc(up + im.src)}" alt="" loading="lazy" decoding="async" width="120" height="120"></button>`).join('');
  return `<div class="bp-gallery">
                <div class="bp-stage">
                    <img class="bp-main" src="${esc(up + first.src)}" alt="${esc(first.alt)}" width="${d.w}" height="${d.h}" fetchpriority="high" decoding="async">
                    <button type="button" class="bp-icon-btn bp-share btn-share" aria-label="${t.share}">${icon('share')}</button>
                    ${imgs.length > 1 ? `<button type="button" class="bp-nav bp-prev" aria-label="${t.prev}">${icon('chevron')}</button><button type="button" class="bp-nav bp-next" aria-label="${t.next}">${icon('chevron')}</button><span class="bp-count" aria-hidden="true">1 / ${imgs.length}</span>` : ''}
                </div>
                ${imgs.length > 1 ? `<div class="bp-thumbs">${thumbs}</div>` : ''}
            </div>`;
}

function amenityItem(key, lang) {
  const a = AMENITIES[key];
  if (!a) throw new Error('unknown amenity ' + key);
  return `<li class="bp-amen-item"><span class="bp-amen-ico">${icon(a.icon)}</span><span>${esc(a.name[lang])}</span></li>`;
}

function info(lang, slug, boat, x) {
  const t = L[lang];
  const tiles = [];
  if (boat.seats) tiles.push(['users', t.seats, t.seatsSub]);
  else if (boat.cap) tiles.push(['users', boat.capNote ? boat.capNote[lang] : t.upTo(boat.cap), t.guests]);
  tiles.push(['captain', t.captain, boat.captain ? boat.captain[lang] : t.included]);
  for (const k of TILE_AMENITIES) {
    if (tiles.length >= 4) break;
    if ((boat.amenities || []).includes(k) && !(k === 'bedroom' && boat.amenities.includes('bedroom2'))) tiles.push([AMENITIES[k].icon, AMENITIES[k].name[lang], '']);
  }
  const tileHtml = tiles.map(([ic, v, s]) => `<div class="bp-tile">${icon(ic)}<strong>${esc(v)}</strong>${s ? `<span>${esc(s)}</span>` : ''}</div>`).join('');

  const am = boat.amenities || [];
  const SHOW = 6;
  const amenHtml = am.length ? `<div class="bp-amen">
                    <h2 class="bp-h">${t.amenities}</h2>
                    <ul class="bp-amen-grid">${am.slice(0, SHOW).map((k) => amenityItem(k, lang)).join('')}</ul>
                    ${am.length > SHOW ? `<button type="button" class="bp-link" data-dialog="bp-amen-dlg">${icon('grid')} ${t.showAll(am.length)}</button>` : ''}
                </div>` : '';

  const marina = (boat.marina ? boat.marina[lang] : x.marina) || t.marinaTbd;
  const main = boat.trips.filter((tr) => tr.group !== 'creek');
  const creekOnly = !main.length;
  const starts = (creekOnly ? boat.trips.map((tr) => (tr.quote ? null : (tr.first ?? tr.p) * Math.max(1, tr.minH ?? 1))) : main.map(startPrice)).filter((v) => v != null);
  const from = starts.length ? Math.min(...starts) : null;
  const perUnit = boat.seats ? ` / ${t.perPerson}` : creekOnly && boat.trips.every((tr) => (tr.minH ?? 1) <= 1) ? ` / ${t.hourUnit}` : '';

  return `<div class="bp-info">
                ${x.badge ? `<span class="bp-badge">${esc(x.badge)}</span>` : ''}
                <h1 class="bp-title">${titleHtml(x.title)}</h1>
                ${ratingLine(lang, slug)}
                <p class="bp-marina">${icon('pin')}<span>${t.marina}</span> <strong>${esc(marina)}</strong></p>
                ${from != null ? `<p class="bp-from">${t.from} <strong>${fmt(from)} ${t.cur}</strong>${perUnit}</p>` : ''}
                <div class="bp-tiles" style="--n:${tiles.length}">${tileHtml}</div>
                ${amenHtml}
                <a class="bp-btn bp-btn-primary" href="#bp-book">${t.choose}</a>
            </div>`;
}

// ------------------------------------------------------------------ reviews (boats-src/reviews.mjs)
const stars = (r, cls = 'bp-stars') => `<span class="${cls}" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => icon('star', `bp-i${i <= Math.round(r) ? ' is-on' : ''}`)).join('')}</span>`;
const score = (r) => Number(r).toFixed(1);

function ratingLine(lang, slug) {
  const rv = REVIEWS[slug];
  if (!rv?.rating) return '';
  return `<a class="bp-rating" href="#bp-reviews" aria-label="${esc(L[lang].rated(score(rv.rating)))}">${stars(rv.rating)}<strong>${score(rv.rating)}</strong><span>${L[lang].outOf}</span></a>`;
}

function reviews(lang, slug, x) {
  const t = L[lang];
  const rv = REVIEWS[slug];
  const name = x.title.replace(/\s*\([^()]*\)\s*$/, '');
  const wa = `https://wa.me/${WA_NUM}?text=${encodeURIComponent(t.rateMsg(name))}`;
  const items = (rv?.items || []).map((c) => `<li class="bp-review">
                        <div class="bp-review-head"><strong>${esc(c.name)}</strong>${c.rating ? stars(c.rating) : ''}${c.date ? `<time datetime="${esc(c.date)}">${esc(c.date)}</time>` : ''}</div>
                        <p dir="auto">${esc(c.text)}</p>
                    </li>`).join('');
  const summary = rv?.rating
    ? `<div class="bp-rv-score"><strong>${score(rv.rating)}</strong><div>${stars(rv.rating)}<span>${t.rated(score(rv.rating))}</span></div></div>
                    <p class="bp-rv-sub">${t.ratedSub}</p>`
    : `<div class="bp-rv-score is-empty">${stars(0)}<strong>${t.noReviews}</strong></div>
                    <p class="bp-rv-sub">${t.noReviewsSub}</p>`;
  return `<section class="bp-reviews" id="bp-reviews" aria-labelledby="bp-reviews-title">
            <h2 class="bp-h2" id="bp-reviews-title">${t.reviews}</h2>
            <div class="bp-rv-grid">
                <div class="bp-rv-card">
                    ${summary}
                    <a class="bp-btn bp-btn-ghost" href="${esc(wa)}" target="_blank" rel="noopener">${icon('whatsapp')} ${t.rateBtn}</a>
                </div>
                ${items ? `<ul class="bp-rv-list">${items}</ul>` : ''}
            </div>
        </section>`;
}

function tripCard(lang, trip, i) {
  const t = L[lang];
  const unit = trip.hourly && (trip.minH ?? 1) <= 1 && !trip.half ? ` / ${t.hourUnit}` : '';
  const label = (sp) => trip.quote ? t.onRequest : sp != null ? `${trip.pkgs || trip.tiers || trip.incl || trip.hourly ? t.fromShort + ' ' : ''}${fmt(sp)} ${t.cur}${unit}` : '';
  const price = label(startPrice(trip)), priceWe = label(startPrice(trip, true));
  const dayAttr = priceWe !== price ? ` data-wd="${esc(price)}" data-we="${esc(priceWe)}"` : '';
  return `<label class="bp-card bp-trip">
                            <input type="radio" name="trip" value="${esc(trip.id)}"${i === 0 ? ' checked' : ''}>
                            <span class="bp-card-ico">${icon(trip.icon || 'anchor')}</span>
                            <span class="bp-card-body"><strong>${esc(trip.name[lang])}</strong>${trip.dur ? `<small>${esc(trip.dur[lang])}</small>` : ''}${trip.desc ? `<small>${esc(trip.desc[lang])}</small>` : ''}<span class="bp-card-price"${dayAttr}>${price}</span></span>
                        </label>`;
}

function pkgBlock(lang, trip) {
  const t = L[lang];
  if (!trip.pkgs) return '';
  return `<div class="bp-pkgs" data-trip="${esc(trip.id)}" hidden>${trip.pkgs.map((p, i) => {
    const lbl = (v) => `${t.fromShort} ${fmt(v)} ${t.cur}${p.perPerson ? ' / ' + t.perPerson : ''}`;
    const wd = lbl(startPrice({ ...trip, pkgs: [p] })), we = lbl(startPrice({ ...trip, pkgs: [p] }, true));
    return `<label class="bp-card bp-pkg">
                            <input type="radio" name="pkg-${esc(trip.id)}" value="${esc(p.id)}"${i === 0 ? ' checked' : ''}>
                            <span class="bp-card-body"><strong>${esc(p.name[lang])}</strong>${p.desc ? `<small>${esc(p.desc[lang])}</small>` : ''}<span class="bp-card-price"${we !== wd ? ` data-wd="${esc(wd)}" data-we="${esc(we)}"` : ''}>${wd}</span></span>
                        </label>`;
  }).join('')}</div>`;
}

function addonCard(lang, a) {
  const t = L[lang];
  const unit = a.unit === 'person' ? ` / ${t.perPerson}` : a.unit === 'hour' ? ` / ${t.hourUnit}` : '';
  const price = a.quote ? t.onRequest : `${a.from ? t.fromShort + ' ' : ''}+${fmt(a.p)} ${t.cur}${unit}`;
  const qty = a.unit === 'hour' ? `<span class="bp-qty" data-qty-for="${esc(a.id)}"><button type="button" class="bp-step-btn" data-step="-1" aria-label="-">${icon('minus')}</button><output>${a.minQty || 1}</output><button type="button" class="bp-step-btn" data-step="1" aria-label="+">${icon('plus')}</button></span>` : '';
  return `<div class="bp-addon-wrap" data-addon="${esc(a.id)}"${a.only ? ` data-only="${esc(a.only.join(' '))}"` : ''}>
                        <label class="bp-card bp-addon">
                            <input type="checkbox" name="addon" value="${esc(a.id)}"${a.group ? ` data-group="${esc(a.group)}"` : ''}>
                            <span class="bp-card-ico">${icon(a.icon || 'plus')}</span>
                            <span class="bp-card-body"><strong>${esc(a.name[lang])}</strong>${a.desc ? `<small>${esc(a.desc[lang])}</small>` : ''}<span class="bp-card-price">${price}</span></span>
                            <span class="bp-tick">${icon('check')}</span>
                        </label>${qty}
                    </div>`;
}

function stepper(name, label, min, max, val) {
  return `<div class="bp-field" data-field="${name}">
                            <span class="bp-label">${label}</span>
                            <span class="bp-qty"><button type="button" class="bp-step-btn" data-step="-1" aria-label="-">${icon('minus')}</button><output name="${name}">${val}</output><button type="button" class="bp-step-btn" data-step="1" aria-label="+">${icon('plus')}</button></span>
                            <small class="bp-hint"></small>
                        </div>`;
}

// Questions for the party trip. Each block shows only when its add-on is ticked (boat-booking.js).
function partyStep(lang, boat) {
  if (!boat.trips.some((tr) => tr.id === 'party')) return '';
  const t = L[lang], p = t.party;
  const has = (id) => (boat.addons || []).find((a) => a.id === id);
  const text = (name, ph, label, max = 60) => `<input type="text" name="${name}" class="bp-input" maxlength="${max}" autocomplete="off" placeholder="${esc(ph)}" aria-label="${esc(label)}">`;
  const chips = (name, label, opts) => `<div class="bp-chips" role="radiogroup" aria-label="${esc(label)}">${opts.map(([v, txt], i) => `<label><input type="radio" name="${name}" value="${v}"${i === 0 ? ' checked' : ''}><span>${esc(txt)}</span></label>`).join('')}</div>`;
  const writing = (name, label) => `<div class="bp-write"><label class="bp-check"><input type="checkbox" name="${name}-on"><span>${esc(label)}</span></label>${text(name, p.textPh, label)}</div>`;
  const q = (id, label, body) => has(id) ? `<div class="bp-q" data-q="${id}" hidden><span class="bp-label">${esc(label)}</span>${body}</div>` : '';
  const fl = has('flowers');
  return `<fieldset class="bp-step" data-step="party" hidden>
                        <legend><span class="bp-num"></span>${p.title}</legend>
                        <div class="bp-qs">
                            <div class="bp-q"><span class="bp-label">${p.type}</span>${text('party-type', p.typePh, p.type)}</div>
                            ${q('cake', p.cake, chips('cake-kind', p.cake, Object.entries(p.cakes)) + text('cake-other', p.cakeOther, p.cakeOther) + writing('cake-text', p.cakeText))}
                            ${q('decor', p.balloon, text('balloon', p.balloonPh, p.balloon) + (fl ? `<span class="bp-label">${esc(p.flowers)}</span>${chips('party-flowers', p.flowers, [['no', p.no], ['yes', `${p.yes} (+${fmt(fl.p)} ${t.cur})`]])}` : ''))}
                            ${q('dinner', p.dinner, chips('dinner-kind', p.dinner, [['burger', p.burger], ['special', p.special]]) + text('dinner-note', p.dinnerPh, p.dinnerPh, 120) + `<small class="bp-hint" data-dinner-hint>${esc(p.dinnerHint)}</small>`)}
                            ${q('dinner-special', p.special, text('dinner-note', p.dinnerPh, p.dinnerPh, 120) + `<small class="bp-hint">${esc(p.dinnerHint)}</small>`)}
                            ${q('bouquet', p.bouquet, writing('bouquet-text', p.bouquetText))}
                        </div>
                    </fieldset>`;
}

function booking(lang, slug, boat, x) {
  const t = L[lang];
  const weekend = boat.trips.some((tr) => hasWeekend(tr) || (tr.pkgs || []).some(hasWeekend));
  const guestsOn = !!(boat.cap || boat.seats);
  const maxG = boat.maxGuests || boat.cap || 1;
  const defG = boat.seats ? 1 : Math.min(6, maxG);
  const addons = boat.addons || [];
  const notes = (boat.notes || []).map((n) => `<li>${icon('info')} ${esc(n[lang])}</li>`).join('');

  return `<section class="bp-book" id="bp-book" aria-labelledby="bp-book-title">
            <h2 class="bp-h2" id="bp-book-title">${t.bookTitle}</h2>
            <div class="bp-book-grid">
                <form class="bp-form" id="bp-form" onsubmit="return false">
                    <fieldset class="bp-step">
                        <legend><span class="bp-num">1</span>${t.s1}</legend>
                        <div class="bp-cards">${boat.trips.map((tr, i) => tripCard(lang, tr, i)).join('')}</div>
                    </fieldset>
                    ${boat.trips.some((tr) => tr.pkgs) ? `<fieldset class="bp-step" data-step="pkg" hidden>
                        <legend><span class="bp-num">2</span>${t.s2}</legend>
                        ${boat.trips.map((tr) => pkgBlock(lang, tr)).join('')}
                    </fieldset>` : ''}
                    <fieldset class="bp-step">
                        <legend><span class="bp-num">${boat.trips.some((tr) => tr.pkgs) ? 3 : 2}</span>${t.s3}</legend>
                        <div class="bp-fields">
                            <div class="bp-field bp-field-date"><label class="bp-label" for="bp-date">${t.date}</label><input type="date" name="date" id="bp-date" class="bp-input"></div>
                            ${weekend ? `<div class="bp-field bp-field-day"><span class="bp-label">${t.day}</span><div class="bp-seg" role="radiogroup"><label><input type="radio" name="day" value="weekday" checked><span>${t.weekday}</span></label><label><input type="radio" name="day" value="weekend"><span>${t.weekend}</span></label></div></div>` : ''}
                            ${guestsOn ? stepper('guests', boat.seats ? t.seatsLbl : t.guestsLbl, boat.minGuests || 1, maxG, defG) : ''}
                            ${boat.trips.some((tr) => tr.hourly) ? stepper('hours', t.hours, 1, 12, 1) : ''}
                        </div>
                        <div class="bp-time-box" data-field="time">
                            <div class="bp-time-head">
                                <span class="bp-label">${icon('clock')} ${t.time}</span>
                                <span class="bp-time-meta" aria-live="polite"></span>
                            </div>
                            <div class="bp-slots" role="radiogroup" aria-label="${t.time}"></div>
                            <div class="bp-busy-note" hidden></div>
                        </div>
                    </fieldset>
                    ${addons.length ? `<fieldset class="bp-step" data-step="addons">
                        <legend><span class="bp-num">${boat.trips.some((tr) => tr.pkgs) ? 4 : 3}</span>${t.s4} <small>(${t.optional})</small></legend>
                        <div class="bp-cards bp-addons">${addons.map((a) => addonCard(lang, a)).join('')}</div>
                    </fieldset>` : ''}
                    ${partyStep(lang, boat)}
                    <fieldset class="bp-step" data-step="contact">
                        <legend><span class="bp-num"></span>${t.contact}</legend>
                        <div class="bp-fields">
                            <label class="bp-field"><span class="bp-label">${t.name}</span><input type="text" name="name" class="bp-input" maxlength="60" autocomplete="name" required></label>
                            <label class="bp-field"><span class="bp-label">${t.phone}</span><input type="tel" name="phone" class="bp-input" maxlength="20" autocomplete="tel" inputmode="tel" dir="ltr" placeholder="05XXXXXXXX" required></label>
                        </div>
                        <p class="bp-err" role="alert" hidden></p>
                    </fieldset>
                    <fieldset class="bp-step" data-step="notes">
                        <legend><span class="bp-num">${(boat.trips.some((tr) => tr.pkgs) ? 4 : 3) + (addons.length ? 1 : 0)}</span>${t.notesLbl} <small>(${t.optional})</small></legend>
                        <textarea name="notes" class="bp-input bp-textarea" rows="3" maxlength="500" placeholder="${esc(t.notesPh)}" aria-label="${esc(t.notesLbl)}"></textarea>
                    </fieldset>
                    ${notes ? `<ul class="bp-notes">${notes}</ul>` : ''}
                </form>
                <aside class="bp-summary" aria-live="polite">
                    <h3>${t.summary}</h3>
                    <ul class="bp-lines"><li class="bp-empty">${t.pickTrip}</li></ul>
                    <div class="bp-total"><span>${t.total}</span><strong class="bp-total-val">—</strong></div>
                    <p class="bp-deposit">${icon('info')} ${esc((boat.deposit || DEFAULT_DEPOSIT)[lang])}</p>
                    <a class="bp-btn bp-btn-wa bp-wa" href="https://wa.me/${WA_NUM}" target="_blank" rel="noopener">${icon('whatsapp')} ${t.wa}</a>
                    <a class="bp-btn bp-btn-ghost" href="tel:${PHONE}">${t.call} ${PHONE}</a>
                    <p class="bp-fine">${t.fine}</p>
                </aside>
            </div>
        </section>
        <div class="bp-mbar" aria-hidden="true">
            <div><small>${t.total}</small><strong class="bp-total-val">—</strong></div>
            <a class="bp-btn bp-btn-wa bp-wa" href="https://wa.me/${WA_NUM}" target="_blank" rel="noopener" tabindex="-1">${icon('whatsapp')} ${t.wa}</a>
        </div>`;
}

function amenDialog(lang, boat) {
  const t = L[lang];
  const am = boat.amenities || [];
  if (am.length <= 6) return '';
  return `<dialog class="bp-dialog" id="bp-amen-dlg" aria-labelledby="bp-amen-dlg-t">
            <button type="button" class="bp-dialog-x" data-close aria-label="${t.close}">${icon('close')}</button>
            <h2 class="bp-h" id="bp-amen-dlg-t">${t.amenities}</h2>
            <ul class="bp-amen-grid">${am.map((k) => amenityItem(k, lang)).join('')}</ul>
        </dialog>`;
}

function tripHours(tr) {
  if (tr.hourly) return null;
  const m = (tr.dur?.en || '').match(/(\d+)\s*hours?/i) || (tr.id || '').match(/(\d+)$/);
  return m ? +m[1] : 6;
}

function clientData(lang, slug, boat, x) {
  const pick = (o) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !['name', 'desc', 'dur', 'icon'].includes(k)));
  const name = (o) => (o.name ? o.name[lang] : '');
  return {
    lang, slug, boat: x.title, url: `https://bookorca.com/${lang === 'en' ? 'en/' : ''}boats/${slug}`,
    cap: boat.maxGuests || boat.cap || null, minGuests: boat.minGuests || 1, seats: !!boat.seats,
    trips: boat.trips.map((tr) => ({ ...pick(tr), durH: tripHours(tr), name: name(tr), pkgs: tr.pkgs ? tr.pkgs.map((p) => ({ ...pick(p), name: name(p) })) : undefined })),
    addons: (boat.addons || []).map((a) => ({ ...pick(a), name: name(a) })),
  };
}

function block(lang, slug, boat, x, up) {
  const icons = ['share', 'chevron', 'pin', 'users', 'captain', 'grid', 'minus', 'plus', 'check', 'close', 'info', 'whatsapp', 'calendar', 'clock', 'star',
    ...(boat.amenities || []).map((k) => AMENITIES[k].icon),
    ...boat.trips.map((tr) => tr.icon || 'anchor'),
    ...(boat.addons || []).map((a) => a.icon || 'plus')];
  const json = JSON.stringify(clientData(lang, slug, boat, x)).replace(/</g, '\\u003c');
  return `<!-- BP:START (generated by boats-src/build.mjs; edit boats-src/data.mjs, not this block) -->
        ${sprite(icons)}
        <section class="bp-hero">
            ${gallery(lang, x, up)}
            ${info(lang, slug, boat, x)}
        </section>
        ${booking(lang, slug, boat, x)}
        ${reviews(lang, slug, x)}
        ${amenDialog(lang, boat)}
        <script type="application/json" id="bp-data">${json}</script>
        <!-- BP:END -->`;
}

// ------------------------------------------------------------------ page surgery
function legacyFrom(main) {
  // Old layout: boat-detail-grid > boat-content-col (title box, slider, specs, prices, extras) + sidebar.
  const gridStart = main.indexOf('<div class="boat-detail-grid">');
  const colStart = main.indexOf('<div class="boat-content-col">', gridStart);
  const colEnd = divEnd(main, colStart);
  const colInner = main.slice(main.indexOf('>', colStart) + 1, colEnd - 6);
  const gridEnd = divEnd(main, gridStart);
  // Drop the title box (the new hero has the title) but keep its description paragraph; drop the slider.
  let rest = colInner;
  const tb = rest.indexOf('<div class="boat-title-box">');
  let desc = '';
  if (tb >= 0) {
    const tbEnd = divEnd(rest, tb);
    const m = rest.slice(tb, tbEnd).match(/<p class="detail-desc"[\s\S]*?<\/p>/);
    desc = m ? m[0] : '';
    rest = rest.slice(0, tb) + rest.slice(tbEnd);
  }
  const sl = rest.search(/<div class="package-slider[^"]*"/);
  if (sl >= 0) rest = rest.slice(0, sl) + rest.slice(divEnd(rest, sl));
  rest = rest.replace(/<!-- Slider -->\s*/, '');
  return { before: main.slice(0, gridStart), legacy: `${desc}\n${rest.trim()}`, after: main.slice(gridEnd) };
}

function convert(file, lang, slug) {
  const boat = BOATS[slug];
  const x = EXTRACTED[slug]?.[lang];
  if (!boat) throw new Error(`no data for ${slug} in data.mjs`);
  if (!x) throw new Error(`no extracted.json entry for ${slug}/${lang}`);
  const up = lang === 'ar' ? '../' : '../../';
  let html = fs.readFileSync(file, 'utf8');
  const gen = block(lang, slug, boat, x, up);

  if (html.includes('<!-- BP:START')) {
    html = html.replace(/<!-- BP:START[\s\S]*?<!-- BP:END -->/, () => gen);
  } else {
    const ms = html.indexOf('<main'), me = html.indexOf('</main>');
    const main = html.slice(ms, me);
    const { before, legacy, after } = legacyFrom(main);
    const t = L[lang];
    const newMain = `${before.trimEnd()}

        ${gen}

            <details class="bp-more" id="details">
                <summary>${icon('info')} ${t.more}</summary>
                <div class="bp-more-body">
                    <!-- BP:LEGACY -->
                    ${legacy}
                    <!-- /BP:LEGACY -->
                </div>
            </details>
        ${after.trimStart()}`;
    html = html.slice(0, ms) + newMain.replace('<main class="detail-main-wrapper">', '<main class="detail-main-wrapper bp-page">') + html.slice(me);
    // The <details> needs the "info" icon even though it sits outside the generated block: it is in the sprite already.
  }

  // Assets: one stylesheet + one script, cache-busted by ASSET_V.
  html = html.replace(/\s*<link rel="stylesheet" href="(\.\.\/)+boat-booking\.css\?v=\d+">/g, '');
  html = html.replace(/\s*<script src="(\.\.\/)+boat-booking\.js\?v=\d+" defer><\/script>/g, '');
  html = html.replace(/\s*<script src="\/track\.js\?v=\d+" defer><\/script>/g, '');
  html = html.replace('</head>', `    <link rel="stylesheet" href="${up}boat-booking.css?v=${ASSET_V}">\n</head>`);
  html = html.replace('</body>', `    <script src="${up}boat-booking.js?v=${ASSET_V}" defer></script>\n    <script src="/track.js?v=1" defer></script>\n</body>`);
  fs.writeFileSync(file, html);
}

const only = process.argv.slice(2);
let n = 0;
for (const [lang, dir] of [['ar', path.join(SITE, 'boats')], ['en', path.join(SITE, 'en/boats')]]) {
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort()) {
    const slug = f.replace(/\.html$/, '');
    if (only.length && !only.includes(slug)) continue;
    convert(path.join(dir, f), lang, slug);
    if (lang === 'ar') writeMeta(slug);
    n++;
  }
}
const unknown = Object.keys(REVIEWS).filter((s) => !BOATS[s]);
if (unknown.length) throw new Error('reviews.mjs: unknown boat ' + unknown.join(', '));
const missing = Object.keys(EXTRACTED).filter((s) => !BOATS[s]);
if (missing.length) throw new Error('missing data: ' + missing.join(', '));
console.log(`built ${n} boat pages`);
