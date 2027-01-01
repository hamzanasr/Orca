// Counts visits, WhatsApp clicks and calls, by traffic source and page. No cookies, no IP, no personal data:
// the browser only sends { e: event, s: source, p: page path } to /api/e (worker/stats.js). Report: /api/stats
(function () {
  'use strict';
  var S = 'orca_src', mem = null;
  try { if (navigator.webdriver || localStorage.getItem('orca_skip')) return; } catch (e) {}

  function detect() {
    var q = new URLSearchParams(location.search), utm = (q.get('utm_source') || '').toLowerCase(), host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (e) {}
    if (host === location.hostname) host = '';
    if (q.has('gclid') || q.has('gad_source')) return 'google-ads';
    var list = [
      [/chatgpt|openai/, 'chatgpt'], [/gemini|bard/, 'gemini'], [/perplexity/, 'perplexity'], [/copilot/, 'copilot'], [/claude/, 'claude'],
      [/(^|\.)google\.|^google$/, 'google'], [/bing/, 'bing'], [/duckduckgo|yahoo|yandex|ecosia|brave/, 'search'],
      [/instagram|^ig$/, 'instagram'], [/tiktok/, 'tiktok'], [/snapchat/, 'snapchat'], [/twitter|^x$|(^|\.)x\.com$|^t\.co$/, 'x'],
      [/facebook|^fb$/, 'facebook'], [/youtube/, 'youtube'], [/whatsapp|wa\.me/, 'whatsapp']
    ];
    var from = [utm, host];
    for (var k = 0; k < 2; k++) for (var i = 0; i < list.length; i++) if (from[k] && list[i][0].test(from[k])) return list[i][1];
    return utm || host ? 'other' : 'direct';
  }
  function send(e, s) {
    var body = JSON.stringify({ e: e, s: s, p: location.pathname });
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/e', body)) return; } catch (x) {}
    try { fetch('/api/e', { method: 'POST', body: body, keepalive: true }).catch(function () {}); } catch (x) {}
  }

  // One visit per browser session; clicks keep the source the session started with.
  try { mem = sessionStorage.getItem(S); } catch (e) {}
  if (!mem) {
    mem = detect();
    try { sessionStorage.setItem(S, mem); } catch (e) {}
    send('visit', mem);
  }

  var last = '', lastAt = 0;
  function click(e) {
    var now = Date.now();
    if (e === last && now - lastAt < 1500) return; // double taps, or a link whose handler also calls window.open
    last = e; lastAt = now;
    send(e, mem);
  }
  var isWa = function (u) { return /^https?:\/\/(wa\.me|api\.whatsapp\.com)\/.*966568390147/.test(u); };
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    if (isWa(a.href)) click('wa'); else if (/^tel:/.test(a.href)) click('tel');
  }, true);
  var open = window.open;
  window.open = function (u) { if (isWa(String(u))) click('wa'); return open.apply(window, arguments); };
})();
