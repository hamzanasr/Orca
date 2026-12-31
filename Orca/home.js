/* Home page: boat search (trip + date + guests), category tabs, card links and the calculator's boat picker.
   Prices and capacity come from home-fleet.js, written by boats-src/home.mjs. The price rules are the same
   as tripPrice() in boat-booking.js, so a card shows what the boat's page will show.
   Every category is open and the tabs jump to one; a search melts them into one filtered grid. */
(function () {
  'use strict';
  var FLEET = window.ORCA_FLEET, fleetEl = document.getElementById('packages');
  if (!FLEET || !fleetEl) return;
  var ar = document.documentElement.lang !== 'en';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var CUR = ar ? 'ر.س' : 'SAR';
  var fmt = function (n) { return Number(n).toLocaleString('en-US') + ' ' + CUR; };
  var form = $('#tripSearch'), tripIn = $('#tsTrip'), dateIn = $('#tsDate'), guestsIn = $('#tsGuests');
  var tabsEl = $('.packages-tabs', fleetEl), sections = $$('.category-section', fleetEl);

  var cards = $$('.minimalist-boat-card', fleetEl).map(function (el) {
    var link = $('.btn-boat-page', el), line = $('.card-price-line', el);
    return { el: el, link: link, href: link.getAttribute('href'), slug: link.getAttribute('href').split('/').pop(), book: $('.btn-card-book', el), line: line, lineHtml: line.innerHTML };
  });

  // ── Tabs: every category is open; a tab jumps to its category ────
  var tabs = $$('.tab-btn', tabsEl);
  var smooth = function () { return matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'; };

  function markTab(tab) {
    tabs.forEach(function (t) {
      t.classList.toggle('is-on', t === tab);
      if (t === tab) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    if (tab && tabsEl.scrollWidth > tabsEl.clientWidth) {
      var a = tab.getBoundingClientRect(), b = tabsEl.getBoundingClientRect();
      tabsEl.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: 'smooth' });
    }
  }
  function refreshLayout() { window.dispatchEvent(new Event('resize')); } // app.js re-reads section positions

  function resetCards() {
    cards.forEach(function (c) {
      c.el.hidden = false; c.el.style.order = '';
      if (c.line.innerHTML !== c.lineHtml) c.line.innerHTML = c.lineHtml;
      c.link.href = c.href; c.book.href = c.href + '#bp-book';
    });
    note.hidden = true;
  }
  var flat = false;
  function showSections() {
    resetCards();
    flat = false;
    fleetEl.classList.remove('is-flat');
    sections.forEach(function (s) { s.hidden = false; });
    refreshLayout();
  }
  function tabFor(id) { return tabs.filter(function (t) { return t.getAttribute('href') === '#' + id; })[0]; }
  function goTo(id) {
    if (flat) showSections();
    var sec = document.getElementById(id);
    if (sec) sec.scrollIntoView({ block: 'start', behavior: smooth() });
    markTab(tabFor(id));
  }
  // Light up the tab of the category in view.
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      if (flat) return;
      es.forEach(function (e) { if (e.isIntersecting) markTab(tabFor(e.target.id)); });
    }, { rootMargin: '-120px 0px -60% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }
  // One flat grid, each boat once. `match` returns null to leave a boat out, or {order}.
  function showFlat(match) {
    var seen = {}, shown = 0;
    flat = true;
    markTab(null);
    fleetEl.classList.add('is-flat');
    sections.forEach(function (s) { s.hidden = false; });
    cards.forEach(function (c) {
      var m = seen[c.slug] ? null : match(c);
      seen[c.slug] = 1;
      c.el.hidden = !m;
      if (m) { shown++; c.el.style.order = m.order || 0; }
    });
    refreshLayout();
    return shown;
  }
  // Capture phase: app.js also listens on the tabs (it scrolls to the category).
  tabsEl.addEventListener('click', function (e) {
    var tab = e.target.closest('.tab-btn');
    if (!tab) return;
    e.preventDefault(); e.stopPropagation();
    clearUrl();
    goTo(tab.getAttribute('href').slice(1));
  }, true);

  // ── Search ──────────────────────────────────────────────────────
  var note = document.createElement('div');
  note.className = 'fleet-note'; note.hidden = true; note.setAttribute('role', 'status');
  tabsEl.parentNode.insertBefore(note, tabsEl.nextSibling);

  function isWeekend(v) { var d = new Date(v + 'T12:00:00').getDay(); return d === 4 || d === 5 || d === 6; }
  // Same rules as boat-booking.js. Returns null when the price is on request.
  function price(t, p, guests, we, hours) {
    var o = p || t, plus = t.plus || 0;
    if (t.quote || o.quote) return null;
    if (o.hourly || t.hourly) {
      var rate = we && o.w != null ? o.w : o.p + (we && o.wPlus ? o.wPlus : 0);
      return (o.first != null ? o.first : rate) + (hours - 1) * rate + plus;
    }
    if (o.tiers) {
      var tier = o.tiers[o.tiers.length - 1];
      for (var i = 0; i < o.tiers.length; i++) if (guests <= o.tiers[i][0]) { tier = o.tiers[i]; break; }
      return (we ? (tier[2] != null ? tier[2] : tier[1] + (o.wPlus || 0)) : tier[1]) + plus;
    }
    var base = we ? (o.w != null ? o.w : o.p + (o.wPlus || 0)) : o.p;
    if (o.perPerson) return base * guests + plus;
    if (o.incl && guests > o.incl) base += (guests - o.incl) * (o.extra || 0);
    return base + plus;
  }
  // The boat's cheapest way to do this trip with this many guests, or null if it cannot.
  function offer(slug, key, guests, we) {
    var b = FLEET[slug], best = null;
    if (!b) return null;
    b.trips.forEach(function (t) {
      if (t.keys.indexOf(key) < 0) return;
      (t.pkgs || [null]).forEach(function (p) {
        var max = (p && p.max) || t.max || b.cap || 10; // 10: boats with no capacity on record
        if (guests > max) return;
        var hourly = t.hourly || (p && p.hourly), h = hourly ? Math.max(1, (p && p.minH) || t.minH || 1) : t.h;
        var v = price(t, p, guests, we, h);
        if (!best || (v != null && (best.v == null || v < best.v))) best = { v: v, id: t.id, h: h, hourly: hourly, from: !!t.pkgs, per: t.perPerson || (p && p.perPerson) };
      });
    });
    return best;
  }
  function hoursText(h) { return ar ? (h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : h + (h > 10 ? ' ساعة' : ' ساعات')) : h + (h === 1 ? ' hour' : ' hours'); }
  function guestsText(n) { return ar ? (n === 1 ? 'شخص واحد' : n === 2 ? 'شخصان' : n + (n > 10 ? ' شخصاً' : ' أشخاص')) : n + (n === 1 ? ' guest' : ' guests'); }
  function boatsText(n) { return ar ? (n === 1 ? 'قارب واحد' : n === 2 ? 'قاربان' : n + (n > 10 ? ' قارباً' : ' قوارب')) : n + (n === 1 ? ' boat' : ' boats'); }
  function dateText(v) {
    try { return new Date(v + 'T12:00:00').toLocaleDateString(ar ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return v; }
  }
  function guests() { return Math.min(170, Math.max(1, Math.round(+guestsIn.value) || 1)); }
  function query() { return 'trip=' + tripIn.value + '&guests=' + guests() + (dateIn.value ? '&date=' + dateIn.value : ''); }
  function clearUrl() { if (/[?&]trip=/.test(location.search)) history.replaceState(null, '', location.pathname); }

  function search(scroll) {
    var key = tripIn.value, n = guests(), date = dateIn.value, name = tripIn.options[tripIn.selectedIndex].text;
    guestsIn.value = n;
    resetCards();
    var shown = showFlat(function (c) {
      var o = offer(c.slug, key, n, !!date && isWeekend(date));
      if (!o) return null;
      var unit = o.hourly && o.h === 1 ? '/ ' + (ar ? 'للساعة' : 'per hour') : '/ ' + hoursText(o.h);
      c.line.innerHTML = '';
      if (o.from) { var f = document.createElement('span'); f.className = 'cpl-from'; f.textContent = ar ? 'ابتداء من' : 'From'; c.line.appendChild(f); }
      var s = document.createElement('strong'); s.textContent = o.v == null ? (ar ? 'السعر عند الطلب' : 'Price on request') : fmt(o.v); c.line.appendChild(s);
      var u = document.createElement('span'); u.className = 'cpl-unit'; u.textContent = unit; c.line.appendChild(u);
      var g = document.createElement('span'); g.className = 'cpl-tag'; g.textContent = o.per ? (ar ? 'رحلة مشتركة، ' : 'Shared trip, ') + (ar ? 'مقاعد: ' : 'seats: ') + n : name; c.line.appendChild(g);
      var q = '?trip=' + o.id + '&guests=' + n + (date ? '&date=' + date : '');
      c.link.href = c.href + q; c.book.href = c.href + q + '#bp-book';
      return { order: o.per ? 1e6 : (o.v == null ? 9e5 : o.v) }; // cheapest first, shared seats last
    });
    markTab(null);
    note.innerHTML = '';
    var txt = document.createElement('p');
    var what = [name, guestsText(n)].concat(date ? [dateText(date)] : []).join(ar ? '، ' : ', ');
    txt.textContent = shown ? boatsText(shown) + ': ' + what + (ar ? '. الأرخص أولاً.' : '. Cheapest first.')
      : (ar ? 'لا يوجد قارب لهذا الاختيار: ' : 'No boat fits: ') + what + (ar ? '. قلّل العدد أو اختر رحلة أخرى.' : '. Try fewer guests or another trip.');
    var back = document.createElement('button');
    back.type = 'button'; back.textContent = ar ? 'إلغاء البحث' : 'Clear search';
    back.addEventListener('click', function () { clearUrl(); showSections(); tabsEl.scrollIntoView({ block: 'start', behavior: smooth() }); });
    note.appendChild(txt); note.appendChild(back);
    note.hidden = false;
    history.replaceState(null, '', location.pathname + '?' + query());
    if (scroll) note.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }

  if (form) {
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    dateIn.min = today.toISOString().slice(0, 10);
    form.addEventListener('submit', function (e) { e.preventDefault(); search(true); });
    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]');
      if (b) guestsIn.value = Math.min(170, Math.max(1, guests() + +b.dataset.step));
    });
    var dateBox = dateIn.parentNode;
    dateBox.dataset.hint = ar ? 'اختر التاريخ' : 'Pick a date';
    var hint = function () { dateBox.classList.toggle('is-empty', !dateIn.value); };
    dateBox.classList.add('ts-date'); dateIn.addEventListener('input', hint); dateIn.addEventListener('change', hint); hint();
    // Open the calendar wherever the date box is clicked, not only on its small icon.
    dateIn.addEventListener('click', function () { try { dateIn.showPicker(); } catch (e) { /* the browser opens it itself */ } });
  }

  // ── Cards: photo and name open the boat's page ──────────────────
  cards.forEach(function (c) {
    c.el.addEventListener('click', function (e) {
      if (e.target.closest('a,button')) return;
      if (e.target.closest('.package-slider,.package-name')) c.link.click();
    });
  });

  // ── Calculator: choose the boat inside it ───────────────────────
  var calcTitle = $('#selectedVesselTitle');
  if (calcTitle && window.openCalculatorModal) setupCalc();
  else document.addEventListener('DOMContentLoaded', function () { if (calcTitle && window.openCalculatorModal) setupCalc(); });
  function setupCalc() {
    var pick = document.createElement('select'), done = {};
    pick.className = 'calc-boat-pick';
    pick.setAttribute('aria-label', ar ? 'القارب' : 'Boat');
    cards.forEach(function (c) {
      var id = c.book.dataset.calc;
      if (!id || done[id]) return;
      done[id] = 1;
      var o = document.createElement('option'); o.value = id; o.textContent = $('.package-name', c.el).textContent.trim(); pick.appendChild(o);
    });
    calcTitle.parentNode.insertBefore(pick, calcTitle.nextSibling);
    calcTitle.classList.add('sr-only');
    pick.addEventListener('change', function () { window.openCalculatorModal(pick.value); });
    // app.js rewrites the title every time the calculator opens on a boat: follow it.
    new MutationObserver(function () {
      pick.value = $('#bookingMode').value === 'individual' ? 'individual' : $('#vesselType').value;
    }).observe(calcTitle, { childList: true, characterData: true, subtree: true });
    pick.value = $('#vesselType').value;
  }

  // ── Header: clear over the hero, white after it ─────────────────
  var header = $('#mainHeader'), hero = $('#hero');
  if (header && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { header.classList.toggle('is-top', es[0].isIntersecting); }, { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
  }

  // ── Start: links to a category, to a boat card, or a saved search ──
  function openHash() {
    var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
    var sec = el && el.closest('.category-section');
    if (!sec) return false;
    if (flat) showSections();
    el.scrollIntoView({ block: 'start' });
    markTab(tabFor(sec.id));
    return true;
  }
  window.addEventListener('hashchange', openHash);
  var saved = new URLSearchParams(location.search), key = saved.get('trip');
  if (form && $$('option', tripIn).some(function (o) { return o.value === key; })) {
    tripIn.value = key;
    if (+saved.get('guests')) guestsIn.value = +saved.get('guests');
    if ((saved.get('date') || '') >= dateIn.min) { dateIn.value = saved.get('date'); dateIn.dispatchEvent(new Event('change')); }
    search(!location.hash);
  } else if (!openHash()) showSections();
})();
