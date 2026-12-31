// Visit and click counters. The site sends { e, s, p } (Orca/track.js); only totals are stored:
// (day, event, source, page) → count. No IP, cookie, user agent or phone number is kept.
//
//   POST /api/e      → counts one event. Does nothing until the STATS binding exists in wrangler.jsonc
//   GET  /api/stats  → Arabic report page; POST { code?, days } → the numbers, for the team only
//
// Numbers are a guide, not accounting: anyone can send events, ad blockers hide some, and a WhatsApp click is
// not a booking. Browsers of team members who opened the report are not counted (localStorage orca_skip).
import { teamGate } from './confirm.js';

const EVENTS = ['visit', 'wa', 'tel'];
const SOURCES = ['chatgpt', 'gemini', 'perplexity', 'copilot', 'claude', 'google', 'google-ads', 'bing', 'search', 'instagram', 'tiktok', 'snapchat', 'x', 'facebook', 'youtube', 'whatsapp', 'other', 'direct'];
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|python|monitor/i;
const DAY_ROWS = 3000; // a flood of made-up pages is folded into /other
const KEEP_DAYS = 400;

const riyadhDay = (ms) => new Date(ms + 3 * 3600000).toISOString().slice(0, 10);
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});
const stub = (env) => env.STATS.get(env.STATS.idFromName('main'));

export function cleanPage(p) {
  let s = String(p || '');
  s = s.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  return /^\/[A-Za-z0-9\-_/]{0,90}$/.test(s) ? s : '/other';
}

// One object holds every counter (SQLite).
export class Stats {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS c (day TEXT, e TEXT, s TEXT, p TEXT, n INTEGER NOT NULL, PRIMARY KEY (day, e, s, p)) WITHOUT ROWID');
    this.day = ''; this.rows = 0;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/add') {
      const { e, s, p } = await request.json();
      const day = riyadhDay(Date.now());
      if (day !== this.day) {
        this.day = day;
        this.rows = this.sql.exec('SELECT COUNT(*) AS n FROM c WHERE day = ?', day).one().n;
        this.sql.exec('DELETE FROM c WHERE day < ?', riyadhDay(Date.now() - KEEP_DAYS * 86400000));
      }
      const hit = this.sql.exec('UPDATE c SET n = n + 1 WHERE day = ? AND e = ? AND s = ? AND p = ? RETURNING n', day, e, s, p).toArray();
      if (!hit.length) {
        this.sql.exec('INSERT INTO c VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', day, e, s, this.rows < DAY_ROWS ? p : '/other');
        this.rows++;
      }
      return new Response(null, { status: 204 });
    }
    const from = url.searchParams.get('from');
    const q = (by) => this.sql.exec(`SELECT ${by} AS k, e, SUM(n) AS n FROM c WHERE day >= ? GROUP BY ${by}, e`, from).toArray();
    const first = this.sql.exec('SELECT MIN(day) AS d FROM c').one().d;
    return Response.json({ from, first, day: q('day'), source: q('s'), page: q('p') });
  }
}

export async function handleEvent(request, url, env) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const none = new Response(null, { status: 204 });
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'forbidden' }, 403);
  if (!env.STATS || BOTS.test(request.headers.get('User-Agent') || 'bot')) return none;
  if (Number(request.headers.get('Content-Length') || 0) > 500) return json({ error: 'too_large' }, 413);
  let b;
  try { b = JSON.parse((await request.text()).slice(0, 500)); } catch { b = null; }
  if (!b || !EVENTS.includes(b.e) || !SOURCES.includes(b.s)) return json({ error: 'bad_request' }, 400);
  if (env.EVENT_LIMIT) {
    const { success } = await env.EVENT_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
    if (!success) return none;
  }
  try {
    await stub(env).fetch('https://stats/add', { method: 'POST', body: JSON.stringify({ e: b.e, s: b.s, p: cleanPage(b.p) }) });
  } catch (err) { console.error('stats_add', err); } // counting must never get in the visitor's way
  return none;
}

export async function handleStats(request, url, env) {
  if (request.method === 'GET' || request.method === 'HEAD') return page();
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'forbidden' }, 403);
  let b;
  try { b = await request.json(); } catch { b = null; }
  if (!b || typeof b !== 'object') return json({ error: 'bad_request' }, 400);
  if (!env.STATS || !env.GOOGLE_PRIVATE_KEY) return json({ error: 'not_configured' }, 503);
  const gate = await teamGate(request, env, b.code, '/api/stats');
  if (gate.error) return json({ error: gate.error }, gate.status);
  const days = [1, 7, 30, 90, 365].includes(b.days) ? b.days : 30;
  const r = await stub(env).fetch('https://stats/report?from=' + riyadhDay(Date.now() - (days - 1) * 86400000));
  return json(await r.json(), 200, gate.headers);
}

const CSS = `@font-face{font-family:P;src:url(/font/plex-arabic-400.woff2);unicode-range:U+0600-06FF}@font-face{font-family:P;src:url(/font/plex-arabic-700.woff2);font-weight:700;unicode-range:U+0600-06FF}
*{box-sizing:border-box}body{margin:0;background:#f4f7fa;color:#0b2545;font:16px/1.7 P,system-ui,sans-serif}main{max-width:860px;margin:auto;padding:20px 16px 48px}
h1{font-size:1.4rem;margin:0}h2{font-size:1.05rem;margin:28px 0 8px}.sub,.foot{color:#56657a;font-size:.9rem;margin:4px 0 0}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:16px}.tiles div{background:#fff;border:1px solid #e3e8ee;border-radius:14px;padding:14px}.tiles b{display:block;font-size:1.7rem;line-height:1.3}.tiles span{color:#56657a;font-size:.88rem}
.days{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}button{font:inherit;font-weight:700;min-height:44px;padding:6px 16px;border-radius:12px;border:1px solid #cfd8e3;background:#fff;color:#0b2545;cursor:pointer}button[aria-pressed=true],#go{background:#0b2545;color:#fff;border-color:#0b2545}
.wrap{overflow-x:auto;background:#fff;border:1px solid #e3e8ee;border-radius:14px}table{width:100%;border-collapse:collapse}th,td{padding:9px 14px;text-align:start;border-bottom:1px solid #eef2f6;white-space:nowrap}thead th{font-size:.85rem;color:#56657a}tr:last-child>*{border-bottom:0}td{font-variant-numeric:tabular-nums}
#login{background:#fff;border:1px solid #e3e8ee;border-radius:14px;padding:18px;margin-top:18px;max-width:360px}label{display:block;font-weight:700;margin-bottom:6px}input{font:inherit;width:100%;min-height:48px;padding:8px 12px;border:1px solid #cfd8e3;border-radius:12px;margin-bottom:12px}#msg{color:#a3470b;font-weight:700}[hidden]{display:none!important}`;

const SCRIPT = `
var $=function(i){return document.getElementById(i)},days=30,NAMES={chatgpt:'ChatGPT',gemini:'Gemini',perplexity:'Perplexity',copilot:'Copilot',claude:'Claude',google:'بحث قوقل','google-ads':'إعلانات قوقل',bing:'Bing',search:'محركات بحث أخرى',instagram:'انستقرام',tiktok:'تيك توك',snapchat:'سناب شات',x:'إكس',facebook:'فيسبوك',youtube:'يوتيوب',whatsapp:'واتساب',other:'مواقع أخرى',direct:'مباشر أو غير معروف'};
var ERR={code_required:'',code_wrong:'الرمز غير صحيح.',code_limit:'محاولات كثيرة. انتظر دقيقة وجرّب.',not_configured:'العدّاد غير مفعّل على السيرفر بعد.'};
function f(n){return (n||0).toLocaleString('en-US')}
function pct(a,b){return b?(Math.round(a/b*1000)/10)+'%':'—'}
function group(rows){var m={};rows.forEach(function(r){(m[r.k]=m[r.k]||{k:r.k,visit:0,wa:0,tel:0})[r.e]=r.n});return Object.keys(m).map(function(k){return m[k]})}
function table(id,head,rows){var t=document.createElement('table'),h=t.createTHead().insertRow();head.forEach(function(x){var c=document.createElement('th');c.scope='col';c.textContent=x;h.appendChild(c)});var b=t.createTBody();rows.forEach(function(r){var tr=b.insertRow();r.forEach(function(x){var c=tr.insertCell(),i=document.createElement('bdi');i.textContent=x;if(x[0]==='/')i.dir='ltr';c.appendChild(i)})});$(id).replaceChildren(t)}
function show(j){
  var s=group(j.source),sum=function(k){return s.reduce(function(a,r){return a+r[k]},0)},v=sum('visit'),w=sum('wa'),t=sum('tel');
  $('v').textContent=f(v);$('w').textContent=f(w);$('t').textContent=f(t);$('r').textContent=pct(w+t,v);
  s.sort(function(a,b){return b.wa+b.tel-a.wa-a.tel||b.visit-a.visit});
  table('src',['المصدر','زيارات','واتساب','اتصال','تواصل من كل 100 زيارة'],s.map(function(r){return [NAMES[r.k]||r.k,f(r.visit),f(r.wa),f(r.tel),pct(r.wa+r.tel,r.visit)]}));
  var p=group(j.page);
  table('pg',['الصفحة','ضغط واتساب','ضغط اتصال','بدأت الزيارة منها'],p.slice().sort(function(a,b){return b.wa+b.tel-a.wa-a.tel||b.visit-a.visit}).slice(0,30).map(function(r){return [r.k,f(r.wa),f(r.tel),f(r.visit)]}));
  table('dy',['اليوم','زيارات','واتساب','اتصال'],group(j.day).sort(function(a,b){return a.k<b.k?1:-1}).map(function(r){return [r.k,f(r.visit),f(r.wa),f(r.tel)]}));
  $('since').textContent=j.first?'العدّاد شغّال من '+j.first+'.':'ما وصلت أي زيارة بعد.';
}
function load(code){
  $('msg').textContent='';
  fetch('/api/stats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({days:days,code:code||''})}).then(function(r){return r.json()}).then(function(j){
    if(j.error){$('login').hidden=j.error==='not_configured';$('out').hidden=true;$('msg').textContent=j.error in ERR?ERR[j.error]:'صار خطأ. جرّب مرة ثانية.';return}
    try{localStorage.setItem('orca_skip','1')}catch(e){}
    $('login').hidden=true;$('out').hidden=false;show(j)
  }).catch(function(){$('msg').textContent='ما وصل رد من الموقع. جرّب مرة ثانية.'})}
document.querySelectorAll('[data-d]').forEach(function(b){b.onclick=function(){days=+b.dataset.d;document.querySelectorAll('[data-d]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});load()}});
$('login').onsubmit=function(e){e.preventDefault();load($('code').value)};
load();`;

function page() {
  const nonce = crypto.randomUUID();
  return new Response(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>أرقام الموقع | أوركا</title><style>${CSS}</style></head><body><main>
<h1>من وين يجون العملاء؟</h1><p class="sub">زيارات الموقع وضغطات واتساب والاتصال، حسب المصدر والصفحة.</p>
<p id="msg" role="status"></p>
<form id="login" hidden><label for="code">رمز الفريق</label><input id="code" type="password" autocomplete="current-password"><button id="go">دخول</button></form>
<div id="out" hidden>
<div class="days" role="group" aria-label="الفترة"><button type="button" data-d="1" aria-pressed="false">اليوم</button><button type="button" data-d="7" aria-pressed="false">7 أيام</button><button type="button" data-d="30" aria-pressed="true">30 يوم</button><button type="button" data-d="90" aria-pressed="false">90 يوم</button><button type="button" data-d="365" aria-pressed="false">سنة</button></div>
<div class="tiles"><div><b id="v"></b><span>زيارة</span></div><div><b id="w"></b><span>ضغطة واتساب</span></div><div><b id="t"></b><span>ضغطة اتصال</span></div><div><b id="r"></b><span>نسبة التواصل</span></div></div>
<h2>حسب المصدر</h2><div class="wrap" id="src"></div>
<h2>حسب الصفحة (أعلى 30)</h2><div class="wrap" id="pg"></div>
<h2>حسب اليوم</h2><div class="wrap" id="dy"></div>
<p class="foot"><span id="since"></span> الضغطة على واتساب مو حجز مؤكد. وبعض تطبيقات الذكاء الاصطناعي ما ترسل مصدرها، فتظهر ضمن «مباشر أو غير معروف». أجهزة الفريق اللي فتحت هذه الصفحة ما تنحسب.</p>
</div></main><script nonce="${nonce}">${SCRIPT}</script></body></html>`, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'same-origin', 'X-Robots-Tag': 'noindex',
      'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; connect-src 'self'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    },
  });
}
