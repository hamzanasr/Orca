// Booking confirmation: the 📅 link in the WhatsApp message opens this page, and the ORCA team
// saves the booking straight into that boat's own Google Calendar.
// (Google's "add event" links can't be trusted to pick the calendar, so we write it ourselves.)
//
//   GET  /api/cal?b=<slug>&d=<date>&s=<time>&h=<hours>…  → confirmation page (never writes);
//        without d or s, the page asks the team for the date and time
//   POST /api/cal  { q, code?, items?, discount?, force?, nonce?, undo? } → save / undo, team only
//
// The link also sits in the customer's chat, so saving needs the team code. ORCA chose a short code
// that is easy to share. This repo is public and a short code can be worked out from its hash, so treat
// it as a guard against accidents, not as a real secret. Wrong guesses are rate limited (wrangler.jsonc).
// To change the code: replace the SHA-256 below. Old devices are signed out.
const TEAM_CODE_SHA256 = 'e78f27ab3ef177a9926e6b90e572b9853ce6cf4d87512836e9ae85807ec9d7fe';
const COOKIE = 'orca_team';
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
const sar = (n) => n.toLocaleString('en-US') + ' ريال';

function durationLabel(h) {
  if (h === 0.5) return 'نصف ساعة';
  if (h === 1) return 'ساعة';
  if (h === 2) return 'ساعتان';
  return String(h).replace('.5', '½') + ' ' + (h > 2 && h < 11 ? 'ساعات' : 'ساعة');
}

const fmt = (ms, opts) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', ...opts }).format(ms);
const fmtDay = (ms) => fmt(ms, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtTime = (ms) => fmt(ms, { hour: 'numeric', minute: '2-digit' });

// Trips the home-page calculator offers that a boat page may not list.
const TRIP_NAMES = {
  bayada: 'جزيرة بياضة', 'abu-tair': 'جزيرة أبو طير', 'khor-saud': 'خور سعود', creek: 'جولة الخور (شرم أبحر)',
  fishing: 'رحلة صيد', 'fishing-6': 'رحلة صيد (6 ساعات)', 'fishing-8': 'رحلة صيد (8 ساعات)', 'fishing-10': 'رحلة صيد (10 ساعات)',
  'fishing-12': 'رحلة صيد (12 ساعة)', 'sport-fishing': 'صيد رياضي', trolling: 'صيد الجر', mix: 'رحلة مشكّلة', 'fishing-add': 'بياضة + ساعة صيد',
};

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
  const label = (map, id) => (map && Object.prototype.hasOwnProperty.call(map, id) ? map[id] : id.slice(0, 60));
  const boat = meta.name || slug;
  const tripId = get('tr');
  const pkgId = get('pk');
  const trip = tripId ? label({ ...TRIP_NAMES, ...meta.trips }, tripId) : '';
  const pkg = pkgId ? label(meta.pkgs, pkgId) : '';
  const addons = get('ad').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 30).map((raw) => {
    const [id, qty] = raw.split(':');
    return label(meta.addons, id) + (Number(qty) > 1 ? ' × ' + Number(qty) : '');
  });
  const guests = get('g').slice(0, 10);
  const note = get('nt').slice(0, 200);
  const price = get('p');
  const day = get('dy');

  const rows = [
    ['القارب', boat],
    trip && ['الرحلة', trip + (pkg ? ' — ' + pkg : '')],
    !missing && ['التاريخ', fmtDay(startMs)],
    !missing && ['الوقت', `${fmtTime(startMs)} – ${fmtTime(endMs)}`],
    !missing && ['المدة', durationLabel(hours)],
    (day === 'we' || day === 'wd') && ['اليوم', day === 'we' ? 'ويكند' : 'وسط الأسبوع'],
    guests && ['عدد الأشخاص', guests],
    addons.length && ['الإضافات', addons.join('، ')],
    note && ['ملاحظات', note],
    /^\d{1,7}$/.test(price) && ['الإجمالي التقديري', sar(Number(price))],
  ].filter(Boolean);

  return {
    slug, boat, startMs, endMs, rows, missing, price: /^\d{1,7}$/.test(price) ? Number(price) : null, date, start, hours: get('h') ? hours : 6,
    title: 'حجز: ' + boat + (trip ? ' — ' + trip : '') + (pkg ? ' (' + pkg + ')' : ''),
    key: JSON.stringify([slug, startMs, endMs, tripId, pkgId, guests, get('ad'), note, price]),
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
  const rows = [...bk.rows, ...extra.map(([name, v]) => ['بند إضافي - ' + name, sar(v)])];
  let off = 0;
  if (discount) {
    const pct = discount.unit === 'pct';
    const value = amount(discount.value, pct ? 100 : 9999999);
    off = pct ? Math.round((before * value) / 100) : value;
    // A discount needs a price to come off, and can't exceed it.
    if (!value || bk.price === null || off > before) return null;
    rows.push(['الخصم', sar(off) + (pct ? ` (${value}%)` : '')]);
  }
  if (bk.price !== null) rows.push(['الإجمالي النهائي', sar(before - off)]);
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

async function handleSave(request, url, env, deps) {
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'forbidden' }, 403);
  let body;
  try { body = await request.json(); } catch { body = null; }
  if (!body || typeof body !== 'object') return json({ error: 'bad_request' }, 400);
  if (!env.GOOGLE_CLIENT_EMAIL || !env.GOOGLE_PRIVATE_KEY) return json({ error: 'not_configured' }, 503);

  // Team only: a device that entered the code once keeps an HttpOnly cookie for a year.
  const session = await sessionToken(env);
  const cookie = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)orca_team=([a-f0-9]{64})/);
  const headers = {};
  if (!cookie || !sameText(cookie[1], session)) {
    const code = latinDigits(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return json({ error: 'code_required' }, 401);
    if (env.CODE_LIMIT) {
      const { success } = await env.CODE_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
      if (!success) return json({ error: 'code_limit' }, 429);
    }
    if (!sameText(await sha256(code), TEAM_CODE_SHA256)) return json({ error: 'code_wrong' }, 401);
    headers['Set-Cookie'] = `${COOKIE}=${session}; Path=/api/cal; Max-Age=31536000; HttpOnly; Secure; SameSite=Strict`;
  }

  const parsed = parseBooking(new URLSearchParams(String(body.q || '')), deps.CALENDARS, deps.BOAT_META);
  if (!parsed || parsed.missing) return json({ error: 'bad_link' }, 400, headers);
  const bk = applyExtras(parsed, body.items, body.discount);
  if (!bk) return json({ error: 'bad_extras' }, 400, headers);
  const calId = deps.CALENDARS[bk.slug];

  try {
    const token = await deps.getAccessToken(env.GOOGLE_CLIENT_EMAIL.trim(), env.GOOGLE_PRIVATE_KEY.trim());

    if (body.undo) {
      if (!/^orca[a-f0-9]{40}$/.test(String(body.undo))) return json({ error: 'bad_request' }, 400, headers);
      const del = await google(token, 'DELETE', calId, '/' + body.undo);
      if (!del.ok && del.status !== 410 && del.status !== 404) throw new Error('delete_' + del.status);
      return json({ ok: true, undone: true }, 200, headers);
    }

    // Same booking → same event id, so tapping twice can't create it twice. "Save anyway" adds a nonce.
    const nonce = body.force ? String(body.nonce || '').slice(0, 64) : '';
    const id = 'orca' + (await sha256(bk.key + nonce)).slice(0, 40);

    const list = await google(token, 'GET', calId, '?' + new URLSearchParams({
      timeMin: new Date(bk.startMs).toISOString(),
      timeMax: new Date(bk.endMs).toISOString(),
      singleEvents: 'true',
      maxResults: '50',
    }));
    if (!list.ok) throw new Error('list_' + list.status);
    const overlaps = (list.data.items || []).filter((e) => e.status !== 'cancelled' && e.transparency !== 'transparent');
    if (overlaps.some((e) => e.id === id)) return json({ ok: true, already: true, id }, 200, headers);
    if (overlaps.length && !body.force) {
      return json({
        error: 'conflict',
        events: overlaps.slice(0, 5).map((e) => ({
          title: e.summary || 'حجز بدون عنوان',
          when: e.start.dateTime
            ? `${fmtTime(Date.parse(e.start.dateTime))} – ${fmtTime(Date.parse(e.end.dateTime))}`
            : 'طول اليوم',
        })),
      }, 409, headers);
    }

    const event = {
      id,
      status: 'confirmed',
      summary: bk.title,
      description: bk.rows.map(([k, v]) => k + ': ' + v).join('\n') + '\nصفحة القارب: https://bookorca.com/boats/' + bk.slug,
      start: { dateTime: new Date(bk.startMs).toISOString(), timeZone: 'Asia/Riyadh' },
      end: { dateTime: new Date(bk.endMs).toISOString(), timeZone: 'Asia/Riyadh' },
    };
    let saved = await google(token, 'POST', calId, '', event);
    // 409: this id was used before and then deleted (undo). Bring it back.
    if (saved.status === 409) saved = await google(token, 'PUT', calId, '/' + id, event);
    if (!saved.ok) throw new Error('save_' + saved.status);
    return json({ ok: true, id }, 200, headers);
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
.pair{display:grid;grid-template-columns:minmax(0,1fr) 120px;gap:0 12px}.pair .name{direction:rtl;text-align:right}
.total{display:flex;justify-content:space-between;gap:16px;margin:6px 0 18px;padding:12px 0;border-top:2px solid #0a1f33;font-weight:700;font-size:20px}
button{width:100%;min-height:52px;font:inherit;font-size:18px;font-weight:700;border:0;border-radius:10px;background:#0a1f33;color:#fff;cursor:pointer}
button:disabled{opacity:.55;cursor:default}button.alt{background:#fff;color:#0a1f33;border:1px solid #8496a6;margin-top:10px}
button#add{min-height:44px;font-size:16px;margin:0 0 18px}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #c9a24b;outline-offset:2px}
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
function base(){return $('p')?num($('p')):PRICE}
function query(){
  var p=new URLSearchParams(location.search);
  if($('p')&&base())p.set('p',base());
  if($('d')){
    var h=parseFloat($('h').value);
    if(!$('d').value||!$('s').value||!(h>0&&h<=24))return '';
    p.set('d',$('d').value);p.set('s',$('s').value.slice(0,5));p.set('h',h);
  }
  return p.toString();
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
$('fields').addEventListener('input',function(){go.hidden=false;force.hidden=true;msg.hidden=true;showTotal()});
$('add').onclick=function(){var row=addItem();if(row)row.querySelector('.name').focus()};
addItem();showTotal();
function send(extra){
  var q=query();if(!q){say('حدد التاريخ ووقت الانطلاق والمدة أول.','warn');return}
  var x=extras();if(x.err){say(x.err,'warn');return}
  busy(true);
  var body=Object.assign({q:q,code:code.value,nonce:nonce,items:x.items,discount:x.discount},extra);
  fetch('/api/cal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  .then(function(r){return r.json()}).then(function(j){
    busy(false);
    if(['code_required','code_wrong','code_limit'].indexOf(j.error)<0)box.hidden=true;
    if(j.undone){undo.hidden=true;force.hidden=true;go.hidden=false;lock(false);say('تم إلغاء التسجيل، والموعد رجع متاح.','warn');return}
    if(j.ok){savedId=j.id;lock(true);go.hidden=true;undo.hidden=false;
      force.hidden=!j.already;force.textContent='سجّله كحجز ثاني';
      say(j.already?'هذا الحجز مسجّل من قبل في تقويم '+BOAT+'.':'تم تسجيل الحجز في تقويم '+BOAT+'.','ok');return}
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
<dl>${bk.rows.slice(1).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<div id="fields">${bk.missing ? `<div class="when"><div><label for="d">التاريخ</label><input id="d" type="date" value="${esc(bk.date)}"></div>
<div><label for="s">وقت الانطلاق</label><input id="s" type="time" step="1800" value="${esc(bk.start)}"></div>
<div><label for="h">المدة (ساعات)</label><input id="h" type="number" inputmode="decimal" min="0.5" max="24" step="0.5" value="${bk.hours}"></div></div>` : ''}
${bk.price === null ? '<label for="p">سعر الرحلة (ريال)</label><input id="p" type="text" inputmode="numeric" autocomplete="off">' : ''}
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
<p class="foot">هذه الصفحة لفريق أوركا. إذا كنت عميلاً، فريقنا يأكد لك الموعد على واتساب.</p>
<script nonce="${nonce}">var BOAT=${JSON.stringify(bk.boat).replace(/</g, '\\u003c')},PRICE=${bk.price || 0};${SCRIPT}</script>`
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
