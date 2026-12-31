// Booking confirmation: the 📅 link in the WhatsApp message opens this page, and the ORCA team
// saves the booking straight into that boat's own Google Calendar.
// (Google's "add event" links can't be trusted to pick the calendar, so we write it ourselves.)
//
//   GET  /api/cal?b=<slug>&d=<date>&s=<time>&h=<hours>…  → confirmation page (never writes);
//        the team can change the date, time, duration, price, name and mobile there before saving
//   POST /api/cal  { q, ref?, code?, items?, discount?, prep?, force?, nonce?, undo?, contact? } → team only:
//        save / undo a booking, or (contact) remember the captain, boat location and bank account
//
// After saving, the page shows a message to copy to the customer, in Arabic or English. The captain's
// number, boat location and bank account in it are private, so they are not in this public repo: they are
// kept in a hidden-away event (INFO_ID, 1 Jan 2000) in the boats' own private calendars.
//
// The link also sits in the customer's chat, so saving needs the team code. ORCA chose a short code
// that is easy to share. This repo is public and a short code can be worked out from its hash, so treat
// it as a guard against accidents, not as a real secret. Wrong guesses are rate limited (wrangler.jsonc).
// To change the code: replace the SHA-256 below. Old devices are signed out.
const TEAM_CODE_SHA256 = 'e78f27ab3ef177a9926e6b90e572b9853ce6cf4d87512836e9ae85807ec9d7fe';
const COOKIE = 'orca_team';
const INFO_ID = 'orcainfo0001';
const BANK_SLUG = 'barbaros'; // the bank account is shared by all boats and kept in this boat's calendar
const EVENTS_URL = 'https://www.googleapis.com/calendar/v3/calendars/';

const enc = new TextEncoder();
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sessionToken(env) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(env.GOOGLE_PRIVATE_KEY || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode('orca-team:' + TEAM_CODE_SHA256)));
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

// Arabic keyboards type ٠-٩ (or ۰-۹).
const latinDigits = (s) => String(s).replace(/[٠-٩۰-۹]/g, (c) => c.charCodeAt(0) & 15);
// Every text the customer may get is a pair: [Arabic, English].
const both = (v) => [v, v];
const sar = (n) => [n.toLocaleString('en-US') + ' ريال', n.toLocaleString('en-US') + ' SAR'];

function durationLabel(h) {
  const en = h === 0.5 ? '30 minutes' : h === 1 ? '1 hour' : h + ' hours';
  if (h === 0.5) return ['نصف ساعة', en];
  if (h === 1) return ['ساعة', en];
  if (h === 2) return ['ساعتان', en];
  return [String(h).replace('.5', '½') + ' ' + (h > 2 && h < 11 ? 'ساعات' : 'ساعة'), en];
}

const fmt = (ms, opts, locales = ['ar-SA-u-ca-gregory-nu-latn', 'en-GB']) =>
  locales.map((l) => new Intl.DateTimeFormat(l, { timeZone: 'Asia/Riyadh', ...opts }).format(ms));
const fmtDay = (ms) => fmt(ms, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtTime = (ms) => fmt(ms, { hour: 'numeric', minute: '2-digit' }, ['ar-SA-u-ca-gregory-nu-latn', 'en-US']);
const range = (a, b) => fmtTime(a).map((t, i) => `${t} – ${fmtTime(b)[i]}`);

// Trips the home-page calculator offers that a boat page may not list.
const TRIP_NAMES = {
  bayada: ['جزيرة بياضة', 'Bayada Island'], 'abu-tair': ['جزيرة أبو طير', 'Abu Tair Island'], 'khor-saud': ['خور سعود', 'Khor Saud'],
  creek: ['جولة الخور (شرم أبحر)', 'Obhur creek cruise'], fishing: ['رحلة صيد', 'Fishing trip'],
  'fishing-6': ['رحلة صيد (6 ساعات)', '6-hour fishing trip'], 'fishing-8': ['رحلة صيد (8 ساعات)', '8-hour fishing trip'],
  'fishing-10': ['رحلة صيد (10 ساعات)', '10-hour fishing trip'], 'fishing-12': ['رحلة صيد (12 ساعة)', '12-hour fishing trip'],
  'sport-fishing': ['صيد رياضي', 'Sport fishing'], trolling: ['صيد الجر', 'Trolling fishing'], mix: ['رحلة مشكّلة', 'Mix trip'],
  'fishing-add': ['بياضة + ساعة صيد', 'Bayada + an hour of fishing'],
};
const CAKES = { choc: ['شوكولاتة', 'Chocolate'], van: ['فانيليا', 'Vanilla'], red: ['ريد فيلفيت', 'Red velvet'] };
// Creek trips and parties stay in the creek; every other trip needs a sailing permit (customer ID).
const CREEK_TRIPS = ['creek', 'party'];

const own = (map, id) => (map && Object.prototype.hasOwnProperty.call(map, id) ? map[id] : null);

// Link parameters → booking, or null when the link is broken or names an unknown boat.
// A link without a date or time is fine: `missing` is set and the team fills them in on the page.
export function parseBooking(params, CALENDARS, BOAT_META) {
  const get = (k) => (params.get(k) || '').trim();
  const slug = get('b');
  const date = get('d');
  const start = get('s');
  const hours = parseFloat(get('h') || '1');
  if (!Object.prototype.hasOwnProperty.call(CALENDARS, slug)) return null;
  const missing = !date || !start;
  if (missing && ((date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) || (start && !/^([01]\d|2[0-3]):[0-5]\d$/.test(start)))) return null;
  if (!missing && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start))) return null;
  if (!(hours > 0 && hours <= 24)) return null;
  const startMs = missing ? 0 : Date.parse(`${date}T${start}:00+03:00`);
  if (Number.isNaN(startMs)) return null;
  // Reject dates such as 31 February, which would silently roll over to another day.
  if (!missing && new Date(startMs + 3 * 3600000).toISOString().slice(0, 10) !== date) return null;
  const endMs = startMs + Math.round(hours * 60) * 60000;

  const meta = BOAT_META[slug] || {};
  const en = meta.en || {};
  const label = (kind, id) => {
    const name = own(meta[kind], id);
    return name ? [name, own(en[kind], id) || name] : (kind === 'trips' && own(TRIP_NAMES, id)) || both(id.slice(0, 60));
  };
  const boat = [meta.name || slug, en.name || meta.name || slug];
  const tripId = get('tr');
  const pkgId = get('pk');
  const trip = tripId ? label('trips', tripId) : null;
  const pkg = pkgId ? label('pkgs', pkgId) : null;
  const tripText = trip && trip.map((t, i) => t + (pkg ? ' — ' + pkg[i] : ''));
  const addons = get('ad').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 30).map((raw) => {
    const [id, qty] = raw.split(':');
    return label('addons', id).map((n) => n + (Number(qty) > 1 ? ' × ' + Number(qty) : ''));
  });
  const guests = get('g').slice(0, 10);
  const note = get('nt').slice(0, 200);
  const price = get('p');
  const day = get('dy');
  const name = get('n').slice(0, 60);
  const phone = latinDigits(get('ph')).replace(/[^\d+]/g, '').slice(0, 16);
  // The date decides the rate (Thursday to Saturday is the weekend), also after the team moves the booking.
  const weekend = missing ? day === 'we' : [4, 5, 6].includes(new Date(startMs + 3 * 3600000).getUTCDay());

  // Party answers, sent by Orca/boat-booking.js
  const text = (k, max = 60) => get(k).slice(0, max);
  const cake = text('ck');
  const [, dinner, dinnerNote] = get('dn').match(/^(burger|special)(?::([\s\S]*))?$/) || [];
  const special = (dinnerNote || '').slice(0, 120);
  const party = [
    text('pt') && ['نوع الحفلة', 'Type of party', both(text('pt'))],
    cake && ['نوع الكيك', 'Cake flavour', own(CAKES, cake) || both(cake)],
    text('cw') && ['الكتابة على الكيك', 'Writing on the cake', both(text('cw'))],
    text('bc') && ['لون البالون', 'Balloon colour', both(text('bc'))],
    dinner && ['نوع العشاء', 'Dinner', dinner === 'burger' ? ['برجر', 'Burger'] : ['طلب خاص', 'Special request'].map((t) => t + (special ? ': ' + special : ''))],
    text('bw') && ['الكتابة على الباقة', 'Writing on the bouquet', both(text('bw'))],
  ].filter(Boolean);

  // Rows: [Arabic label, English label, [Arabic, English], where]. where: 'field' = the page has an input
  // for it, 'team' = calendar only, never in the customer message.
  const rows = [
    name && ['الاسم', 'Name', both(name), 'field'],
    phone && ['رقم الجوال', 'Mobile', both(phone), 'field'],
    ['القارب', 'Boat', boat],
    trip && ['الرحلة', 'Trip', tripText],
    !missing && ['التاريخ', 'Date', fmtDay(startMs), 'field'],
    !missing && ['الوقت', 'Time', range(startMs, endMs), 'field'],
    !missing && ['المدة', 'Duration', durationLabel(hours), 'field'],
    (day === 'we' || day === 'wd') && ['اليوم', 'Rate', weekend ? ['ويكند', 'Weekend'] : ['وسط الأسبوع', 'Weekday'], 'team'],
    guests && ['عدد الأشخاص', 'Guests', both(guests)],
    addons.length && ['الإضافات', 'Add-ons', [addons.map((a) => a[0]).join('، '), addons.map((a) => a[1]).join(', ')]],
    ...party,
    note && ['ملاحظات', 'Notes', both(note)],
    /^\d{1,7}$/.test(price) && ['الإجمالي', 'Total', sar(Number(price)), 'field'],
  ].filter(Boolean);

  // Special requests are not in the link's price: the team adds their cost.
  const unpriced = dinner === 'special' || /(^|,)(special|dinner-special)(,|$)/.test(get('ad'));

  // Only added when present, so bookings saved from older links keep their event id.
  const added = [name, phone, ...party.map((q) => q[2][0])].filter(Boolean);
  return {
    slug, boat: boat[0], startMs, endMs, rows, missing, price: /^\d{1,7}$/.test(price) ? Number(price) : null, date, start, hours: get('h') ? hours : 6,
    name, phone, tripId, trips: meta.trips || {}, marina: meta.marina || null, unpriced, permit: !CREEK_TRIPS.includes(tripId),
    title: 'حجز: ' + boat[0] + (trip ? ' — ' + trip[0] : '') + (pkg ? ' (' + pkg[0] + ')' : ''),
    key: JSON.stringify([slug, startMs, endMs, tripId, pkgId, guests, get('ad'), note, price, ...(added.length ? [added] : [])]),
  };
}

// Extra items and a discount the team adds on the page. They come in the POST body, never from the link,
// so a customer can't put a discount in the link. Returns the booking with them, or null when invalid.
export function applyExtras(bk, items, discount) {
  const list = items == null ? [] : items;
  if (!Array.isArray(list) || list.length > 20) return null;
  const amount = (v, max) => (Number.isInteger(v) && v > 0 && v <= max ? v : 0);
  const extra = [];
  for (const it of list) {
    const name = String((it && it.name) || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const value = amount(it && it.amount, 9999999);
    if (!name || !value) return null;
    extra.push([name, value]);
  }
  if (!extra.length && !discount) return bk;

  const before = (bk.price || 0) + extra.reduce((sum, [, v]) => sum + v, 0);
  const rows = bk.rows.map((row) => (row[0] === 'الإجمالي' ? ['سعر الرحلة', 'Trip price', row[2], 'field'] : row));
  rows.push(...extra.map(([name, v]) => [name, name, sar(v)]));
  let off = 0;
  if (discount) {
    const pct = discount.unit === 'pct';
    const value = amount(discount.value, pct ? 100 : 9999999);
    off = pct ? Math.round((before * value) / 100) : value;
    // A discount needs a price to come off, and can't exceed it.
    if (!value || bk.price === null || off > before) return null;
    rows.push(['الخصم', 'Discount', sar(off).map((t) => t + (pct ? ` (${value}%)` : ''))]);
  }
  if (bk.price !== null) rows.push(['الإجمالي النهائي', 'Final total', sar(before - off)]);
  return { ...bk, rows, key: bk.key + JSON.stringify([extra, off]) };
}

async function google(token, method, calId, path, body) {
  const res = await fetch(EVENTS_URL + encodeURIComponent(calId) + '/events' + path, {
    method,
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, data: text ? JSON.parse(text) : {} };
}

// ── What the customer message needs ──────────────────────────────
// Rows as text for the customer, kept with the event so reopening the link gives the same message.
const customerDetails = (bk) => [0, 1].map((i) =>
  bk.rows.filter((row) => row[3] !== 'team').map((row) => row[i] + ': ' + row[2][i]).join('\n'));

// Google allows 1024 characters per private property, so long text is split.
function packDetails(details, permit) {
  const props = { orcaPermit: permit ? '1' : '0' };
  details.forEach((text, i) => {
    for (let n = 0; n * 500 < text.length; n++) props[`orcaMsg${i}_${n}`] = text.slice(n * 500, (n + 1) * 500);
  });
  return props;
}
function unpackDetails(props) {
  const read = (i) => { let out = ''; for (let n = 0; props[`orcaMsg${i}_${n}`]; n++) out += props[`orcaMsg${i}_${n}`]; return out; };
  return read(0) ? { details: [read(0), read(1)], permit: props.orcaPermit === '1' } : null;
}

async function readInfo(token, calId) {
  const res = await google(token, 'GET', calId, '/' + INFO_ID);
  if (!res.ok && res.status !== 404 && res.status !== 410) throw new Error('info_' + res.status);
  if (!res.ok || res.data.status === 'cancelled') return {};
  return (res.data.extendedProperties && res.data.extendedProperties.private) || {};
}

async function writeInfo(token, calId, changes) {
  const event = {
    id: INFO_ID,
    status: 'confirmed',
    summary: 'بيانات أوركا لرسالة العميل (لا تحذف)',
    start: { date: '2000-01-01' },
    end: { date: '2000-01-02' },
    transparency: 'transparent',
    extendedProperties: { private: { ...(await readInfo(token, calId)), ...changes } },
  };
  let res = await google(token, 'PUT', calId, '/' + INFO_ID, event);
  if (res.status === 404) res = await google(token, 'POST', calId, '', event);
  if (!res.ok) throw new Error('info_save_' + res.status);
}

// null when it can't be read: the booking is saved by then, so this must not fail the request.
async function readContact(token, calId, bankCal) {
  try {
    const [boat, shared] = await Promise.all([readInfo(token, calId), readInfo(token, bankCal)]);
    return { captain: boat.captain || '', location: boat.location || '', bank: shared.bank || '' };
  } catch (err) {
    console.error('contact read failed', String((err && err.message) || err));
    return null;
  }
}

// Team only: a device that entered the code once keeps an HttpOnly cookie for a year.
// → { headers } to add to the reply, or { error, status }.
export async function teamGate(request, env, rawCode, cookiePath) {
  const session = await sessionToken(env);
  const cookie = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)orca_team=([a-f0-9]{64})/);
  if (cookie && sameText(cookie[1], session)) return { headers: {} };
  const code = latinDigits(rawCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code) return { error: 'code_required', status: 401 };
  if (env.CODE_LIMIT) {
    const { success } = await env.CODE_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
    if (!success) return { error: 'code_limit', status: 429 };
  }
  if (!sameText(await sha256(code), TEAM_CODE_SHA256)) return { error: 'code_wrong', status: 401 };
  return { headers: { 'Set-Cookie': `${COOKIE}=${session}; Path=${cookiePath}; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict` } };
}

async function handleSave(request, url, env, deps) {
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'forbidden' }, 403);
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ error: 'bad_request' }, 400);
  if (!env.GOOGLE_CLIENT_EMAIL || !env.GOOGLE_PRIVATE_KEY) return json({ error: 'not_configured' }, 503);

  const gate = await teamGate(request, env, body.code, '/api/cal');
  if (gate.error) return json({ error: gate.error }, gate.status);
  const { headers } = gate;

  const parsed = parseBooking(new URLSearchParams(String(body.q || '')), deps.CALENDARS, deps.BOAT_META);
  if (!parsed || (parsed.missing && !body.contact)) return json({ error: 'bad_link' }, 400, headers);
  const bk = applyExtras(parsed, body.items, body.discount);
  // Preparation time keeps the boat busy after the trip. There is no gap between trips unless the team adds it.
  const prep = body.prep == null ? 0 : body.prep;
  if (!bk || !Number.isInteger(prep) || prep < 0 || prep > 240) return json({ error: 'bad_extras' }, 400, headers);
  const busyEndMs = bk.endMs + prep * 60000;
  const bankCal = deps.CALENDARS[BANK_SLUG];
  const calId = deps.CALENDARS[bk.slug];

  try {
    const token = await deps.getAccessToken(env.GOOGLE_CLIENT_EMAIL.trim(), env.GOOGLE_PRIVATE_KEY.trim());

    if (body.undo) {
      if (!/^orca[a-f0-9]{40}$/.test(String(body.undo))) return json({ error: 'bad_request' }, 400, headers);
      const del = await google(token, 'DELETE', calId, '/' + body.undo);
      if (!del.ok && del.status !== 410 && del.status !== 404) throw new Error('delete_' + del.status);
      return json({ ok: true, undone: true }, 200, headers);
    }

    if (body.contact) {
      const text = (k) => (typeof body.contact[k] === 'string' ? body.contact[k].trim().slice(0, 1000) : null);
      const boatInfo = Object.fromEntries(['captain', 'location'].map((k) => [k, text(k)]).filter(([, v]) => v !== null));
      const bank = text('bank');
      if (Object.keys(boatInfo).length) await writeInfo(token, calId, boatInfo);
      if (bank !== null) await writeInfo(token, bankCal, { bank });
      return json({ ok: true }, 200, headers);
    }

    const reply = async (event, extra = {}) => {
      const stored = event && unpackDetails((event.extendedProperties && event.extendedProperties.private) || {});
      return json({
        ok: true, ...(stored || { details: customerDetails(bk), permit: bk.permit }), ...extra,
        contact: await readContact(token, calId, bankCal),
      }, 200, headers);
    };

    // The link itself identifies the booking, so opening it again finds the booking even after the team
    // changed its time or price. Links without a date and time are the same for everyone: no reference.
    const origin = body.ref ? parseBooking(new URLSearchParams(String(body.ref)), deps.CALENDARS, deps.BOAT_META) : null;
    const ref = origin && !origin.missing && origin.slug === bk.slug ? (await sha256(origin.key)).slice(0, 40) : '';
    if (ref && !body.force) {
      const found = await google(token, 'GET', calId, '?' + new URLSearchParams({ privateExtendedProperty: 'orcaRef=' + ref, maxResults: '5' }));
      if (!found.ok) throw new Error('find_' + found.status);
      const event = (found.data.items || []).find((e) => e.status !== 'cancelled');
      if (event) {
        const at = Date.parse(event.start.dateTime);
        return await reply(event, { already: true, id: event.id, when: fmtDay(at)[0] + '، ' + fmtTime(at)[0] });
      }
    }

    // Same booking → same event id, so tapping twice can't create it twice. "Save anyway" adds a nonce.
    const nonce = body.force ? String(body.nonce || '').slice(0, 64) : '';
    const id = 'orca' + (await sha256(bk.key + nonce)).slice(0, 40);

    const list = await google(token, 'GET', calId, '?' + new URLSearchParams({
      timeMin: new Date(bk.startMs).toISOString(),
      timeMax: new Date(busyEndMs).toISOString(),
      singleEvents: 'true',
      maxResults: '50',
    }));
    if (!list.ok) throw new Error('list_' + list.status);
    const overlaps = (list.data.items || []).filter((e) => e.status !== 'cancelled' && e.transparency !== 'transparent');
    const same = overlaps.find((e) => e.id === id);
    if (same) return await reply(same, { already: true, id });
    if (overlaps.length && !body.force) {
      return json({
        error: 'conflict',
        events: overlaps.slice(0, 5).map((e) => ({
          title: e.summary || 'حجز بدون عنوان',
          when: e.start.dateTime
            ? range(Date.parse(e.start.dateTime), Date.parse(e.end.dateTime))[0]
            : 'طول اليوم',
        })),
      }, 409, headers);
    }

    const event = {
      id,
      status: 'confirmed',
      summary: bk.title,
      description: bk.rows.map((row) => row[0] + ': ' + row[2][0]).join('\n') + (prep ? `\nتجهيز بعد الرحلة: ${prep} دقيقة` : '') + '\nصفحة القارب: https://bookorca.com/boats/' + bk.slug,
      start: { dateTime: new Date(bk.startMs).toISOString(), timeZone: 'Asia/Riyadh' },
      end: { dateTime: new Date(busyEndMs).toISOString(), timeZone: 'Asia/Riyadh' },
      extendedProperties: { private: { ...(ref ? { orcaRef: ref } : {}), ...packDetails(customerDetails(bk), bk.permit) } },
    };
    let saved = await google(token, 'POST', calId, '', event);
    // 409: this id was used before and then deleted (undo). Bring it back.
    if (saved.status === 409) saved = await google(token, 'PUT', calId, '/' + id, event);
    if (!saved.ok) throw new Error('save_' + saved.status);
    return await reply(null, { id });
  } catch (err) {
    console.error('booking save failed', String((err && err.message) || err));
    return json({ error: 'google_failed', detail: String((err && err.message) || '').slice(0, 60) }, 502, headers);
  }
}

const CSS = `
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;min-height:100vh;background:#0a1f33;color:#0a1f33;font:16px/1.7 "Plex",system-ui,sans-serif;display:flex;justify-content:center;padding:24px 16px}
@font-face{font-family:Plex;src:url(/font/plex-arabic-400.woff2);font-weight:400}
@font-face{font-family:Plex;src:url(/font/plex-arabic-700.woff2);font-weight:700}
main{width:100%;max-width:460px;background:#fff;border-radius:16px;padding:24px;align-self:flex-start}
h1{font-size:24px;line-height:1.4;margin:0 0 4px}.sub{margin:0 0 16px;color:#4b5d6e}
dl{margin:0 0 20px}dl div{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid #e6ebf0}
dt{color:#4b5d6e;flex:none}dd{margin:0;font-weight:700;text-align:left;overflow-wrap:anywhere}
dl:empty{display:none}.when{display:grid;grid-template-columns:1fr 1fr;gap:0 12px;margin-bottom:8px}.when>div:first-child{grid-column:1/-1}
label{display:block;font-weight:700;margin-bottom:6px}
input{width:100%;font:inherit;font-size:18px;padding:12px;border:1px solid #8496a6;border-radius:10px;margin-bottom:12px;direction:ltr;text-align:center}
select{width:100%;font:inherit;font-size:18px;padding:12px;border:1px solid #8496a6;border-radius:10px;margin-bottom:12px;background:#fff;color:inherit}
.pair{display:grid;grid-template-columns:minmax(0,1fr) 120px;gap:0 12px}.pair .name,input.ar{direction:rtl;text-align:right}
.total{display:flex;justify-content:space-between;gap:16px;margin:6px 0 18px;padding:12px 0;border-top:2px solid #0a1f33;font-weight:700;font-size:20px}
button{width:100%;min-height:52px;font:inherit;font-size:18px;font-weight:700;border:0;border-radius:10px;background:#0a1f33;color:#fff;cursor:pointer}
button:disabled{opacity:.55;cursor:default}button.alt{background:#fff;color:#0a1f33;border:1px solid #8496a6;margin-top:10px}
textarea{width:100%;font:inherit;font-size:16px;line-height:1.7;padding:12px;border:1px solid #8496a6;border-radius:10px;margin-bottom:12px;resize:vertical}
.hint{margin:-4px 0 14px;font-size:14px;color:#6b4a00}
#share{margin-top:24px;padding-top:20px;border-top:2px solid #0a1f33}h2{font-size:20px;line-height:1.4;margin:0 0 14px}
.lang{display:grid;grid-template-columns:1fr 1fr;gap:8px;border:0;margin:6px 0 12px;padding:0}.lang legend{font-weight:700;padding:0;margin-bottom:6px}
.lang label{position:relative;margin:0;cursor:pointer}.lang input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.lang span{display:block;padding:10px;text-align:center;border:1px solid #8496a6;border-radius:10px}
.lang input:checked+span{background:#0a1f33;border-color:#0a1f33;color:#fff}.lang input:focus-visible+span{outline:3px solid #c9a24b;outline-offset:2px}
button#add{min-height:44px;font-size:16px;margin:0 0 18px}
button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #c9a24b;outline-offset:2px}
#msg{border-radius:10px;padding:12px 14px;margin-bottom:14px;white-space:pre-line}
.ok{background:#e4f5ea;color:#0f5a2c}.bad{background:#fdeceb;color:#8f1d15}.warn{background:#fff4d9;color:#6b4a00}
.foot{margin:16px 0 0;font-size:14px;color:#4b5d6e}`;

const SCRIPT = `
var $=function(i){return document.getElementById(i)},go=$('go'),force=$('force'),undo=$('undo'),msg=$('msg'),box=$('codebox'),code=$('code');
var nonce=Array.from(crypto.getRandomValues(new Uint8Array(12)),function(b){return b.toString(16)}).join('-'),savedId='';
function say(t,c){msg.textContent=t;msg.className=c;msg.hidden=false}
function busy(b){go.disabled=force.disabled=undo.disabled=b}
function num(el){
  var t=el.value.replace(/[٠-٩۰-۹]/g,function(c){return c.charCodeAt(0)&15}).replace(/[,٬\\s]/g,'');
  return t===''?0:/^\\d{1,7}$/.test(t)&&+t>0?+t:NaN;
}
function base(){return num($('p'))}
function phone(){return $('ph').value.replace(/[٠-٩۰-۹]/g,function(c){return c.charCodeAt(0)&15}).replace(/[^0-9+]/g,'')}
function query(){
  var p=new URLSearchParams(location.search),h=parseFloat($('h').value);
  if(!$('d').value||!$('s').value||!(h>0&&h<=24))return '';
  p.set('d',$('d').value);p.set('s',$('s').value.slice(0,5));p.set('h',h);
  var set=function(k,v){if(v)p.set(k,v);else p.delete(k)};
  set('p',base()||'');set('n',$('n').value.trim());set('ph',phone());
  if($('tr'))set('tr',$('tr').value);
  return p.toString();
}
function weekend(d){return [4,5,6].indexOf(new Date(d+'T12:00:00').getDay())>=0}
// The price comes from the customer's link: a new duration or a move to/from the weekend may change it.
function priceHint(){
  var d=$('d'),h=$('h');
  $('phint').hidden=!base()||!(h.value!==h.defaultValue||(d.defaultValue&&d.value&&weekend(d.value)!==weekend(d.defaultValue)));
}
// Items, discount and total as typed; err says what to fix.
function extras(){
  var o={items:[],discount:null,err:''},sum=base();
  if(isNaN(sum)){o.err='اكتب سعر الرحلة رقم صحيح بالريال.';return o}
  Array.from($('items').children).forEach(function(row){
    var name=row.querySelector('.name').value.trim(),v=num(row.querySelector('.amt'));
    if(!name&&v===0)return;
    if(!name||!v){o.err='كل بند يحتاج اسم ومبلغ صحيح بالريال.';return}
    o.items.push({name:name,amount:v});sum+=v;
  });
  if(o.err)return o;
  var d=num($('disc')),pct=$('unit').value==='pct';
  if(d!==0){
    var off=pct?Math.round(sum*d/100):d;
    if(isNaN(d)||(pct&&d>100)){o.err='اكتب الخصم رقم صحيح.';return o}
    if(!base()){o.err='اكتب سعر الرحلة أول عشان ينحسب الخصم.';return o}
    if(off>sum){o.err='الخصم أكبر من الإجمالي.';return o}
    o.discount={value:d,unit:pct?'pct':'sar'};sum-=off;
  }
  o.total=base()?sum:null;return o;
}
function showTotal(){
  var x=extras(),on=!x.err&&x.total!==null;
  $('total').textContent=on?x.total.toLocaleString('en-US')+' ريال':'—';
}
function addItem(){
  if($('items').children.length>=20)return null;
  var row=$('item').content.firstElementChild.cloneNode(true);$('items').appendChild(row);return row;
}
function lock(b){document.querySelectorAll('#fields input,#fields select,#fields button').forEach(function(e){e.disabled=b})}
$('fields').addEventListener('input',function(){go.hidden=false;force.hidden=true;msg.hidden=true;showTotal();priceHint()});
$('add').onclick=function(){var row=addItem();if(row)row.querySelector('.name').focus()};
addItem();showTotal();
// ── Customer message ──
var booking=null,known=null,CONTACT=['captain','location','bank'];
var TXT={
  ar:{hi:'مرحباً',ok:'تم تأكيد حجزك مع أوركا للرحلات البحرية ✅',det:'تفاصيل الحجز',location:'موقع القارب',captain:'رقم الكابتن',bank:'رقم الحساب للتحويل',rules:'التعليمات والشروط والأحكام',
    r1:'يجب الحضور للمرسى قبل الموعد بربع ساعة.',r2:'في حال أي تأخير يتم احتساب وقت التأخير من وقت الحجز.',id:'نرجو منكم إرسال صورة الهوية على هذا الرقم لإصدار تصريح الإبحار.'},
  en:{hi:'Hello',ok:'Your booking with ORCA Marine Trips is confirmed ✅',det:'Booking details',location:'Boat location',captain:'Captain number',bank:'Bank account for the transfer',rules:'Instructions, terms and conditions',
    r1:'Please arrive at the marina 15 minutes before your trip.',r2:'Any delay is counted from your booked time.',id:'Please send a photo of your ID to this number so we can issue the sailing permit.'}
};
function lang(){return document.querySelector('input[name=lang]:checked').value}
function message(){
  var l=lang(),t=TXT[l],name=$('n').value.trim(),out=[t.hi+(name?' '+name:'')+(l==='ar'?'،':','),t.ok,'','*'+t.det+'*',booking.details[l==='ar'?0:1],''];
  ['location','captain','bank'].forEach(function(k){
    var v=$('c-'+k).value.trim();
    if(k==='location'&&l==='en'&&MARINA)v=v.replace(MARINA[0],MARINA[1]);
    if(v)out.push('*'+t[k]+':*'+(v.indexOf('\\n')<0?' ':'\\n')+v);
  });
  if(out[out.length-1])out.push('');
  out.push('*'+t.rules+'*','• '+t.r1,'• '+t.r2);
  if(booking.permit)out.push('• '+t.id);
  return out.join('\\n');
}
function preview(){
  $('text').value=message();$('text').dir=lang()==='ar'?'rtl':'ltr';
  var empty=CONTACT.filter(function(k){return !$('c-'+k).value.trim()}).map(function(k){return TXT.ar[k]});
  $('lack').hidden=!empty.length;$('lack').textContent='ناقص في الرسالة: '+empty.join('، ')+'.';
  $('copied').hidden=true;
}
function share(j){
  booking=j;known=j.contact;
  CONTACT.forEach(function(k){$('c-'+k).value=known&&known[k]||(k==='location'&&MARINA?MARINA[0]:'')});
  $('share').hidden=false;preview();
}
function copyText(){
  var el=$('text'),old=function(){el.focus();el.select();return document.execCommand('copy')?Promise.resolve():Promise.reject()};
  return navigator.clipboard?navigator.clipboard.writeText(el.value).catch(old):old();
}
// Remember what changed, so the next message comes ready.
function remember(){
  var c={};CONTACT.forEach(function(k){var v=$('c-'+k).value.trim();if(v&&v!==(known&&known[k])&&!(k==='location'&&MARINA&&v===MARINA[0]))c[k]=v});
  if(!Object.keys(c).length)return;
  fetch('/api/cal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:query(),code:code.value,contact:c})})
  .then(function(r){return r.json()}).then(function(j){
    if(!j.ok)throw 0;
    known=Object.assign(known||{captain:'',location:'',bank:''},c);
  }).catch(function(){$('copied').textContent='انسخت الرسالة، لكن البيانات ما انحفظت للمرة الجاية.'});
}
CONTACT.forEach(function(k){$('c-'+k).addEventListener('input',preview)});
document.querySelectorAll('input[name=lang]').forEach(function(e){e.addEventListener('change',preview)});
$('copy').onclick=function(){
  copyText().then(function(){$('copied').textContent='انسخت الرسالة. الصقها للعميل في واتساب.';$('copied').hidden=false;remember()},
    function(){$('copied').textContent='المتصفح منع النسخ. حدد النص وانسخه يدوي.';$('copied').hidden=false});
};
function send(extra){
  var q=query();if(!q){say('حدد التاريخ ووقت الانطلاق والمدة أول.','warn');return}
  if($('tr')&&!$('tr').value){say('اختر نوع الرحلة أول.','warn');return}
  var x=extras();if(x.err){say(x.err,'warn');return}
  busy(true);
  var body=Object.assign({q:q,ref:location.search.slice(1),prep:+$('prep').value,code:code.value,nonce:nonce,items:x.items,discount:x.discount},extra);
  fetch('/api/cal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  .then(function(r){return r.json()}).then(function(j){
    busy(false);
    if(['code_required','code_wrong','code_limit'].indexOf(j.error)<0)box.hidden=true;
    if(j.undone){$('share').hidden=true;undo.hidden=true;force.hidden=true;go.hidden=false;lock(false);say('تم إلغاء التسجيل، والموعد رجع متاح.','warn');return}
    if(j.ok){savedId=j.id;lock(true);go.hidden=true;undo.hidden=false;
      force.hidden=!j.already;force.textContent='سجّله كحجز ثاني';
      share(j);
      say(j.already?'هذا الحجز مسجّل من قبل في تقويم '+BOAT+(j.when?':\\n'+j.when+'\\nلتعديله: اضغط تراجع، عدّل، ثم أكّد من جديد.':'.'):'تم تسجيل الحجز في تقويم '+BOAT+'.','ok');return}
    if(j.error==='code_required'){box.hidden=false;code.focus();say('اكتب رمز الفريق. ينكتب مرة وحدة على هذا الجهاز.','warn');return}
    if(j.error==='code_wrong'){box.hidden=false;code.focus();say('الرمز غير صحيح.','bad');return}
    if(j.error==='code_limit'){box.hidden=false;say('محاولات كثيرة. انتظر دقيقة وجرّب مرة ثانية.','bad');return}
    if(j.error==='bad_extras'){say('راجع البنود والخصم، فيه رقم غير صحيح.','bad');return}
    if(j.error==='conflict'){go.hidden=true;force.hidden=false;force.textContent='سجّل رغم التعارض';
      say('الموعد محجوز في تقويم '+BOAT+':\\n'+j.events.map(function(e){return '• '+e.title+' ('+e.when+')'}).join('\\n'),'bad');return}
    say('ما انحفظ الحجز. جرّب مرة ثانية.'+(j.detail?' ('+j.detail+')':''),'bad');
  }).catch(function(){busy(false);say('ما وصل رد من الموقع. اضغط مرة ثانية، والحجز ما يتكرر.','bad')});
}
go.onclick=function(){send({})};force.onclick=function(){send({force:true})};undo.onclick=function(){send({undo:savedId})};
code.onkeydown=function(e){if(e.key==='Enter'&&!go.hidden)send({})};`;

function page(bk) {
  const nonce = crypto.randomUUID();
  const main = bk
    ? `<h1>${esc(bk.boat)}</h1><p class="sub">تأكيد الحجز في تقويم هذا القارب</p>
<dl>${bk.rows.filter((row) => row[0] !== 'القارب' && !row[3]).map((row) => `<div><dt>${esc(row[0])}</dt><dd>${esc(row[2][0])}</dd></div>`).join('')}</dl>
<div id="fields"><label for="n">اسم اللي بيحجز</label><input id="n" class="ar" type="text" maxlength="60" autocomplete="off" value="${esc(bk.name)}">
<label for="ph">رقم الجوال</label><input id="ph" type="tel" maxlength="20" autocomplete="off" value="${esc(bk.phone)}">
${bk.tripId ? '' : `<label for="tr">نوع الرحلة</label><select id="tr"><option value="">اختر الرحلة</option>${Object.entries(bk.trips).map(([id, t]) => `<option value="${esc(id)}">${esc(t)}</option>`).join('')}</select>`}
<div class="when"><div><label for="d">التاريخ</label><input id="d" type="date" value="${esc(bk.date)}"></div>
<div><label for="s">وقت الانطلاق</label><input id="s" type="time" value="${esc(bk.start)}"></div>
<div><label for="h">المدة (ساعات)</label><input id="h" type="number" inputmode="decimal" min="0.5" max="24" step="0.5" value="${bk.hours}"></div></div>
<label for="prep">مدة التجهيز بعد الرحلة</label><select id="prep"><option value="0">بدون</option><option value="15">ربع ساعة</option><option value="30">نصف ساعة</option><option value="45">45 دقيقة</option><option value="60">ساعة</option><option value="90">ساعة ونصف</option><option value="120">ساعتان</option></select>
<label for="p">سعر الرحلة (ريال)</label><input id="p" type="text" inputmode="numeric" autocomplete="off" value="${bk.price || ''}">
<p id="phint" class="hint" hidden>تغيّر الموعد أو المدة، راجع السعر.</p>
${bk.unpriced ? '<p class="hint">السعر ما يشمل الطلب الخاص. أضف تكلفته كبند إضافي.</p>' : ''}
<div class="pair" aria-hidden="true"><label>بند إضافي (اختياري)</label><label>المبلغ (ريال)</label></div>
<div id="items"></div>
<template id="item"><div class="pair"><input class="name" type="text" maxlength="80" autocomplete="off" aria-label="اسم البند"><input class="amt" type="text" inputmode="numeric" autocomplete="off" aria-label="مبلغ البند بالريال"></div></template>
<button id="add" class="alt" type="button">+ بند جديد</button>
<div class="pair"><div><label for="disc">الخصم (اختياري)</label><input id="disc" type="text" inputmode="numeric" autocomplete="off"></div>
<div><label for="unit">نوعه</label><select id="unit"><option value="sar">ريال</option><option value="pct">%</option></select></div></div>
<div class="total"><span>الإجمالي النهائي</span><span id="total">—</span></div></div>
<div id="msg" role="status" hidden></div>
<div id="codebox" hidden><label for="code">رمز الفريق</label><input id="code" type="password" inputmode="numeric" autocomplete="current-password"></div>
<button id="go" type="button">تأكيد الحجز</button>
<button id="force" class="alt" type="button" hidden></button>
<button id="undo" class="alt" type="button" hidden>تراجع عن التسجيل</button>
<section id="share" hidden><h2>رسالة العميل</h2>
<label for="c-captain">رقم الكابتن</label><input id="c-captain" type="tel" maxlength="60" autocomplete="off">
<label for="c-location">موقع القارب</label><textarea id="c-location" rows="2" maxlength="600" placeholder="اسم المرسى ورابط الموقع"></textarea>
<label for="c-bank">رقم الحساب للتحويل (لكل القوارب)</label><textarea id="c-bank" rows="3" maxlength="600" placeholder="البنك، اسم الحساب، الآيبان"></textarea>
<fieldset class="lang"><legend>لغة الرسالة</legend><label><input type="radio" name="lang" value="ar" checked><span>عربي</span></label><label><input type="radio" name="lang" value="en"><span>English</span></label></fieldset>
<label for="text">الرسالة</label><textarea id="text" rows="16"></textarea>
<p id="lack" class="hint" hidden></p>
<button id="copy" type="button">نسخ الرسالة</button><p id="copied" class="foot" role="status" hidden></p></section>
<p class="foot">هذه الصفحة لفريق أوركا. إذا كنت عميلاً، فريقنا يأكد لك الموعد على واتساب.</p>
<script nonce="${nonce}">var BOAT=${JSON.stringify(bk.boat).replace(/</g, '\\u003c')},MARINA=${JSON.stringify(bk.marina).replace(/</g, '\\u003c')};${SCRIPT}</script>`
    : '<h1>الرابط غير صحيح</h1><p class="sub">بيانات الحجز ناقصة أو القارب غير معروف. اطلب من العميل يرسل الحجز من صفحة القارب مرة ثانية.</p>';
  return new Response(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${bk ? esc('تأكيد حجز: ' + bk.boat) : 'رابط غير صحيح'} | أوركا</title><style>${CSS}</style></head><body><main>${main}</main></body></html>`, {
    status: bk ? 200 : 400,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'same-origin',
      'X-Robots-Tag': 'noindex',
      'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; connect-src 'self'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    },
  });
}

export async function handleCal(request, url, env, deps) {
  if (request.method === 'POST') return handleSave(request, url, env, deps);
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method_not_allowed' }, 405);
  return page(parseBooking(url.searchParams, deps.CALENDARS, deps.BOAT_META));
}
