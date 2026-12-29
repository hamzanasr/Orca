/* Boat page: gallery, amenities dialog and the booking box (trip + guests + add-ons = total,
   then a prefilled WhatsApp message). Data comes from <script id="bp-data">, written by
   boats-src/build.mjs. Pricing rules match the comments in boats-src/data.mjs. */
(function () {
  'use strict';
  var dataEl = document.getElementById('bp-data');
  if (!dataEl) return;
  var D = JSON.parse(dataEl.textContent);
  var ar = D.lang !== 'en';
  var CUR = ar ? 'ريال' : 'SAR';
  var fmt = function (n) { return Number(n).toLocaleString('en-US') + ' ' + CUR; };
  var teamLabel = ar ? '📅 تأكيد حجز ' + D.boat + ' (لفريق أوركا):\n' : '📅 Confirm ' + D.boat + ' booking (ORCA team):\n';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ── Gallery ─────────────────────────────────────────────────────
  var main = $('.bp-main');
  var thumbs = $$('.bp-thumb');
  var count = $('.bp-count');
  var cur = 0;
  function show(i) {
    if (!thumbs.length) return;
    cur = (i + thumbs.length) % thumbs.length;
    var t = thumbs[cur];
    if (main.getAttribute('src') !== t.dataset.src) {
      main.classList.add('is-loading');
      main.onload = function () { main.classList.remove('is-loading'); };
      main.src = t.dataset.src;
      main.alt = t.dataset.alt || '';
    }
    thumbs.forEach(function (b, k) {
      b.classList.toggle('is-active', k === cur);
      if (k === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    var strip = t.parentNode;
    var left = t.offsetLeft - (strip.clientWidth - t.clientWidth) / 2;
    if (strip.scrollTo) strip.scrollTo({ left: left, behavior: 'smooth' });
    if (count) count.textContent = (cur + 1) + ' / ' + thumbs.length;
  }
  thumbs.forEach(function (b, k) { b.addEventListener('click', function () { show(k); }); });
  var prev = $('.bp-prev'), next = $('.bp-next');
  if (prev) prev.addEventListener('click', function () { show(cur - 1); });
  if (next) next.addEventListener('click', function () { show(cur + 1); });
  var stage = $('.bp-stage');
  if (stage && thumbs.length > 1) {
    var sx = 0, sy = 0;
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        // swipe toward the reading direction's "next"
        var forward = ar ? dx > 0 : dx < 0;
        show(cur + (forward ? 1 : -1));
      }
    }, { passive: true });
  }

  // ── Dialogs ─────────────────────────────────────────────────────
  $$('[data-dialog]').forEach(function (btn) {
    var dlg = document.getElementById(btn.dataset.dialog);
    if (!dlg) return;
    btn.addEventListener('click', function () {
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      document.documentElement.classList.add('bp-lock');
    });
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('bp-lock'); });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.closest('[data-close]')) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); document.documentElement.classList.remove('bp-lock'); }
    });
  });

  // ── Booking ─────────────────────────────────────────────────────
  var form = $('#bp-form');
  if (!form) return;
  var tripsById = {}; D.trips.forEach(function (t) { tripsById[t.id] = t; });
  var addonsById = {}; D.addons.forEach(function (a) { addonsById[a.id] = a; });
  var guestsField = $('[data-field="guests"]', form);
  var dateIn = $('input[name="date"]', form);
  var hoursField = $('[data-field="hours"]', form);
  var timeField = $('[data-field="time"]', form);
  var notesIn = $('textarea[name="notes"]', form);
  var pkgStep = $('[data-step="pkg"]', form);
  var addonStep = $('[data-step="addons"]', form);
  var partyStep = $('[data-step="party"]', form);
  var nameIn = $('input[name="name"]', form), phoneIn = $('input[name="phone"]', form), errEl = $('.bp-err', form);
  var state = {
    guests: guestsField ? +$('output', guestsField).textContent : null,
    hours: 1,
    qty: {},
    startMin: null,
    availCache: {}
  };

  function trip() { var r = $('input[name="trip"]:checked', form); return r ? tripsById[r.value] : null; }
  function pkg(t) {
    if (!t || !t.pkgs) return null;
    var r = $('input[name="pkg-' + t.id + '"]:checked', form);
    var id = r ? r.value : t.pkgs[0].id;
    for (var i = 0; i < t.pkgs.length; i++) if (t.pkgs[i].id === id) return t.pkgs[i];
    return t.pkgs[0];
  }
  function day() { var r = $('input[name="day"]:checked', form); return r ? r.value : 'weekday'; }
  function maxGuests(t, p) { return (p && p.max) || (t && t.max) || D.cap || 1; }
  function hoursRange(t, p) {
    var o = p || t;
    return { min: o.minH != null ? o.minH : (t.minH != null ? t.minH : 1), max: o.maxH || t.maxH || 6, half: !!(o.half || t.half) };
  }

  // Price of the trip itself (null = on request)
  function tripPrice(t, p, guests, d, hours) {
    var o = p || t;
    var we = d === 'weekend';
    var plus = t.plus || 0;
    if (t.quote || o.quote) return null;
    if (o.hourly || t.hourly) {
      var rate = we && o.w != null ? o.w : o.p + (we && o.wPlus ? o.wPlus : 0);
      var whole = Math.floor(hours), frac = hours - whole;
      var first = o.first != null ? o.first : rate;
      var sum = whole > 0 ? first + (whole - 1) * rate : 0;
      if (frac > 0) sum += o.half != null ? o.half : rate / 2;
      return sum + plus;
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

  function addonApplies(a, t) {
    if (!a.only || !t) return true;
    return a.only.indexOf(t.group) >= 0 || a.only.indexOf(t.id) >= 0;
  }

  // ── Party questions ─────────────────────────────────────────────
  function isParty(t) { return !!(t && t.id === 'party'); }
  function addonBox(id) { return $('.bp-addon-wrap[data-addon="' + id + '"] input', form); }
  function addonOn(id) { var cb = addonBox(id); return !!(cb && cb.checked); }
  function picked(name) { var r = $('input[name="' + name + '"]:checked', form); return r ? r.value : ''; }
  function typed(name) {
    var el = $$('input[name="' + name + '"]', form).filter(function (i) { return !i.hidden && !i.closest('[hidden]'); })[0];
    return el ? el.value.trim() : '';
  }
  function specialDinner(t) { return isParty(t) && addonOn('dinner') && picked('dinner-kind') === 'special'; }
  function syncParty(t) {
    if (!partyStep) return;
    var on = isParty(t);
    partyStep.hidden = !on;
    // On the party trip, natural flowers are asked about under decoration instead of on their own card.
    var fl = addonBox('flowers');
    if (fl) {
      fl.closest('.bp-addon-wrap').classList.toggle('is-moved', on);
      if (on) fl.checked = addonOn('decor') && picked('party-flowers') === 'yes';
    }
    $$('[data-q]', partyStep).forEach(function (q) { q.hidden = !addonOn(q.dataset.q); });
    var show = function (name, yes) { var el = $('input[name="' + name + '"]', partyStep); if (el) el.hidden = !yes; };
    show('cake-other', picked('cake-kind') === 'other');
    ['cake-text', 'bouquet-text'].forEach(function (n) { var c = $('input[name="' + n + '-on"]', partyStep); show(n, c && c.checked); });
    var hint = $('[data-dinner-hint]', partyStep);
    if (hint) { show('dinner-note', specialDinner(t)); hint.hidden = !specialDinner(t); }
  }
  // Answers as [label, text, link parameter, link value]; the same parameters are read in worker/confirm.js.
  function partyAnswers(t) {
    if (!isParty(t)) return [];
    var out = [], add = function (label, text, key, val) { if (text) out.push([label, text, key, val || text]); };
    add(ar ? 'نوع الحفلة' : 'Type of party', typed('party-type'), 'pt');
    if (addonOn('cake')) {
      var kind = picked('cake-kind'), r = $('input[name="cake-kind"]:checked', form);
      var name = kind === 'other' ? typed('cake-other') : r.parentNode.textContent.trim();
      add(ar ? 'نوع الكيك' : 'Cake flavour', name, 'ck', kind === 'other' ? name : kind);
      add(ar ? 'الكتابة على الكيك' : 'Writing on the cake', typed('cake-text'), 'cw');
    }
    if (addonOn('decor')) add(ar ? 'لون البالون' : 'Balloon colour', typed('balloon'), 'bc');
    if (specialDinner(t) || addonOn('dinner-special')) {
      var note = typed('dinner-note'), sp = ar ? 'طلب خاص' : 'Special request';
      add(ar ? 'نوع العشاء' : 'Dinner', sp + (note ? ': ' + note : ''), 'dn', 'special' + (note ? ':' + note : ''));
    } else if (addonOn('dinner')) add(ar ? 'نوع العشاء' : 'Dinner', ar ? 'برجر' : 'Burger', 'dn', 'burger');
    if (addonOn('bouquet')) add(ar ? 'الكتابة على الباقة' : 'Writing on the bouquet', typed('bouquet-text'), 'bw');
    return out;
  }

  // ── Name and mobile (needed for every booking) ──────────────────
  function phoneDigits() {
    return phoneIn.value.replace(/[٠-٩۰-۹]/g, function (c) { return c.charCodeAt(0) & 15; }).replace(/[^0-9+]/g, '').replace(/(?!^)\+/g, '');
  }
  function contactError() {
    if (!nameIn.value.trim()) return [nameIn, ar ? 'اكتب اسم اللي بيحجز.' : 'Write the name on the booking.'];
    if (!/^\+?\d{9,15}$/.test(phoneDigits())) return [phoneIn, ar ? 'اكتب رقم جوال صحيح.' : 'Write a valid mobile number.'];
    return null;
  }
  function showContactError(e) {
    [nameIn, phoneIn].forEach(function (i) { i.setAttribute('aria-invalid', String(!!e && e[0] === i)); });
    errEl.hidden = !e;
    errEl.textContent = e ? e[1] : '';
  }
  $$('.bp-wa').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      // The phone bar walks the customer through what is still missing, one tap at a time.
      var step = a.closest('.bp-mbar') && nextStep();
      if (step && step.el) {
        ev.preventDefault();
        step.el.scrollIntoView({ block: step.block || 'center', behavior: calm ? 'auto' : 'smooth' });
        return;
      }
      var e = contactError();
      showContactError(e);
      if (!e) return;
      ev.preventDefault();
      e[0].focus({ preventScroll: true });
      e[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  });

  // ── Phone bar: the label names the next thing to do ─────────────
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var book = $('#bp-book'), bookSeen = false;
  var barBtn = $('.bp-mbar .bp-wa'), barText = barBtn ? barBtn.lastChild : null, barWa = barText ? barText.textContent : '';
  function nextStep() {
    if (!bookSeen) return { el: book, block: 'start', text: ar ? 'اختار رحلتك' : 'Choose your trip' };
    if (dateIn && !dateIn.value) return { el: $('.bp-field-date', form), text: ar ? 'اختر التاريخ' : 'Choose a date' };
    if (timeField && state.startMin == null && $('.bp-slot', timeField)) return { el: timeField, text: ar ? 'اختر الوقت' : 'Choose a time' };
    if (contactError()) return { text: ar ? 'أكمل بياناتك' : 'Add your details' };
    return null;
  }
  function syncBar() {
    if (!barText) return;
    var s = nextStep();
    barText.textContent = s ? ' ' + s.text : barWa;
    barBtn.classList.toggle('is-step', !!s);
  }

  function setStepper(field, val, min, max, step, label) {
    var out = $('output', field);
    out.textContent = label != null ? label : val;
    var b = $$('.bp-step-btn', field);
    b[0].disabled = val - step < min - 1e-9;
    b[1].disabled = val + step > max + 1e-9;
  }

  function hoursLabel(h) {
    if (h === 0.5) return ar ? 'نصف ساعة' : '½ hr';
    return String(h).replace('.5', '½').replace(/^0/, '');
  }

  // ── Live availability & time slots (Riyadh UTC+3) ───────────────
  function fmtHHMM(min) {
    var m = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  }
  function fmtClock(min) {
    var m = ((min % 1440) + 1440) % 1440;
    var h24 = Math.floor(m / 60), mm = m % 60;
    var pm = h24 >= 12;
    var h12 = h24 % 12 || 12;
    var pad = mm < 10 ? '0' + mm : String(mm);
    return h12 + ':' + pad + ' ' + (ar ? (pm ? 'م' : 'ص') : (pm ? 'PM' : 'AM'));
  }
  var DAY_PARTS = ar ? ['آخر الليل', 'الصباح', 'بعد الظهر', 'المساء'] : ['Late night', 'Morning', 'Afternoon', 'Evening'];
  function partOf(min) { return Math.floor(min / 360); }
  function fmtDur(h) {
    if (h === 0.5) return ar ? 'نصف ساعة' : '30 min';
    if (h === 1) return ar ? 'ساعة' : '1 hr';
    if (h === 2) return ar ? 'ساعتان' : '2 hrs';
    return hoursLabel(h) + ' ' + (ar ? (h > 2 && h < 11 ? 'ساعات' : 'ساعة') : 'hrs');
  }
  function fmtWindow(startMin, durH) {
    var endMin = startMin + Math.round(durH * 60);
    var nextDay = endMin >= 1440 ? (ar ? ' (اليوم التالي)' : ' (next day)') : '';
    return fmtClock(startMin) + ' – ' + fmtClock(endMin) + nextDay;
  }
  function currentDurationHours(t, p) {
    if (!t) return 1;
    var base = (t.hourly || (p && p.hourly)) ? state.hours : (t.durH || 6);
    var extra = 0;
    $$('.bp-addon-wrap', form).forEach(function (w) {
      if (w.hidden) return;
      var cb = $('input', w);
      if (!cb || !cb.checked) return;
      var a = addonsById[w.dataset.addon];
      if (a && a.unit === 'hour') extra += (state.qty[a.id] || a.minQty || 0);
    });
    return base + extra;
  }
  function slotConfig(t, p) {
    if (!t) return { start: 0, end: 1380, step: 60 };
    var isBayada = t.id === 'bayada' || t.id === 'shared-bayada';
    var isHourly = !!(t.hourly || (p && p.hourly));
    var minH = (p && p.minH) || t.minH || 6;
    if (isBayada && (!isHourly || minH >= 6)) {
      return {
        periods: [
          { m: 360, label: ar ? 'الفترة الصباحية' : 'Morning session' },
          { m: 720, label: ar ? 'الفترة المسائية' : 'Evening session' }
        ]
      };
    }
    if (t.group === 'creek') return { start: 0, end: 1410, step: 30 };
    return { start: 0, end: 1380, step: 60 };
  }
  function fetchAvailability(dateVal) {
    if (!timeField || !D.slug || !dateVal) return;
    var cur = state.availCache[dateVal];
    if (cur && (cur.loading || Date.now() - cur.ts < 30000)) return;
    state.availCache[dateVal] = { ts: Date.now(), loading: true, busy: [] };
    fetch('/api/availability?boat=' + encodeURIComponent(D.slug) + '&date=' + encodeURIComponent(dateVal))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        state.availCache[dateVal] = {
          ts: Date.now(),
          loading: false,
          configured: !!j.configured,
          error: !!j.error,
          busy: Array.isArray(j.busy) ? j.busy : []
        };
        sync();
      })
      .catch(function () {
        state.availCache[dateVal] = { ts: Date.now(), loading: false, configured: false, error: true, busy: [] };
        sync();
      });
  }
  function renderSlots(t, p) {
    if (!timeField) return;
    var slotsEl = $('.bp-slots', timeField);
    var metaEl = $('.bp-time-meta', timeField);
    var busyEl = $('.bp-busy-note', timeField);
    var dateVal = dateIn ? dateIn.value : '';
    slotsEl.innerHTML = '';
    busyEl.hidden = true;
    busyEl.innerHTML = '';
    metaEl.classList.remove('is-warn');

    if (!dateVal) {
      state.startMin = null;
      metaEl.textContent = '';
      var msg0 = document.createElement('p');
      msg0.className = 'bp-time-msg';
      msg0.textContent = ar ? 'اختر التاريخ أعلاه لعرض الأوقات المتاحة.' : 'Select a date above to see available times.';
      slotsEl.appendChild(msg0);
      return;
    }

    var entry = state.availCache[dateVal];
    if (!entry) {
      fetchAvailability(dateVal);
      entry = state.availCache[dateVal];
    }
    if (entry && entry.loading) {
      metaEl.textContent = ar ? 'جاري فحص التوفر…' : 'Checking availability…';
      var msgL = document.createElement('p');
      msgL.className = 'bp-time-msg';
      msgL.textContent = ar ? 'جاري تحميل مواعيد القارب لهذا اليوم…' : 'Loading boat schedule for this date…';
      slotsEl.appendChild(msgL);
      return;
    }

    var busy = (entry && entry.busy) || [];
    var durH = currentDurationHours(t, p);
    var cfg = slotConfig(t, p);
    var dayBaseMs = Date.parse(dateVal + 'T00:00:00+03:00');
    var nowCut = Date.now() + 60 * 60000;
    var parsedBusy = busy.map(function (b) { return { s: Date.parse(b.start), e: Date.parse(b.end) }; }).filter(function (b) { return !isNaN(b.s) && !isNaN(b.e); });

    var candidates = [];
    if (cfg.periods) {
      candidates = cfg.periods;
    } else {
      for (var m = cfg.start; m <= cfg.end; m += cfg.step) candidates.push({ m: m });
    }

    var totalCandidates = 0;
    var avail = [];
    for (var idx = 0; idx < candidates.length; idx++) {
      var cand = candidates[idx];
      var sMs = dayBaseMs + cand.m * 60000;
      if (sMs < nowCut) continue;
      totalCandidates++;
      var eMs = sMs + Math.round(durH * 60) * 60000;
      var conflict = false;
      for (var i = 0; i < parsedBusy.length; i++) {
        if (sMs < parsedBusy[i].e && eMs > parsedBusy[i].s) { conflict = true; break; }
      }
      if (!conflict) avail.push(cand);
    }

    if (state.startMin != null && !avail.some(function (c) { return c.m === state.startMin; })) {
      state.startMin = null;
    }

    slotsEl.classList.toggle('is-periods', !!cfg.periods);

    if (!totalCandidates) {
      var msgP = document.createElement('p');
      msgP.className = 'bp-time-msg';
      msgP.textContent = ar ? 'انتهت أوقات الانطلاق المتاحة لهذا اليوم — اختر تاريخاً قادماً.' : 'No remaining departure times today — please pick an upcoming date.';
      slotsEl.appendChild(msgP);
      metaEl.textContent = '';
      return;
    }

    if (!avail.length) {
      metaEl.textContent = ar ? 'محجوز بالكامل' : 'Fully booked';
      metaEl.classList.add('is-warn');
      var msgF = document.createElement('p');
      msgF.className = 'bp-time-msg is-full';
      msgF.textContent = ar
        ? 'هذا اليوم محجوز بالكامل للرحلة المختارة (' + fmtDur(durH) + ') — جرّب تاريخاً آخر أو مدة أقصر.'
        : 'Fully booked on this date for the selected duration (' + fmtDur(durH) + ') — try another date or shorter duration.';
      slotsEl.appendChild(msgF);
      return;
    }

    if (state.startMin != null) {
      metaEl.textContent = fmtWindow(state.startMin, durH) + ' (' + fmtDur(durH) + ')';
    } else if (cfg.periods) {
      metaEl.textContent = ar ? (avail.length === 1 ? 'فترة واحدة متاحة' : 'فترتان متاحتان') : (avail.length + ' sessions available');
    } else {
      metaEl.textContent = ar ? (avail.length + ' وقت متاح · مدة الرحلة ' + fmtDur(durH)) : (avail.length + ' times available · ' + fmtDur(durH));
    }
    // A long list of times is split into parts of the day, one part showing at a time.
    var parts = null;
    if (!cfg.periods && avail.length > 12) {
      parts = DAY_PARTS.map(function (d, i) { return { i: i, name: d, n: avail.filter(function (c) { return partOf(c.m) === i; }).length }; }).filter(function (x) { return x.n; });
      var has = function (i) { return parts.some(function (x) { return x.i === i; }); };
      if (state.part == null || !has(state.part)) state.part = state.startMin != null ? partOf(state.startMin) : has(2) ? 2 : parts[0].i;
      if (parts.length > 1) {
        var tabs = document.createElement('div');
        tabs.className = 'bp-parts';
        parts.forEach(function (x) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'bp-part' + (x.i === state.part ? ' is-on' : '');
          b.dataset.part = String(x.i); b.setAttribute('aria-pressed', String(x.i === state.part));
          b.textContent = x.name;
          tabs.appendChild(b);
        });
        slotsEl.appendChild(tabs);
      }
    }
    avail.forEach(function (cand) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bp-slot' + (cand.label ? ' is-period' : '') + (state.startMin === cand.m ? ' is-on' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', state.startMin === cand.m ? 'true' : 'false');
      btn.dataset.min = String(cand.m);
      if (parts && partOf(cand.m) !== state.part) btn.hidden = true;
      if (cand.label) {
        var st = document.createElement('strong');
        st.textContent = cand.label;
        var sm = document.createElement('small');
        sm.textContent = fmtWindow(cand.m, durH);
        btn.appendChild(st);
        btn.appendChild(sm);
      } else {
        btn.textContent = fmtClock(cand.m);
      }
      slotsEl.appendChild(btn);
    });
  }

  function sync() {
    var t = trip();
    var p = pkg(t);
    // packages
    if (pkgStep) {
      var anyPkg = !!(t && t.pkgs);
      pkgStep.hidden = !anyPkg;
      $$('.bp-pkgs', pkgStep).forEach(function (el) { el.hidden = !t || el.dataset.trip !== t.id; });
    }
    // guests
    if (guestsField) {
      var mx = maxGuests(t, p), mn = D.minGuests || 1;
      state.guests = Math.max(mn, Math.min(mx, state.guests));
      setStepper(guestsField, state.guests, mn, mx, 1);
      var hint = '';
      var o = p || t;
      if (o && o.incl && o.extra) hint = ar ? ('السعر يشمل ' + o.incl + '، والشخص الإضافي ' + o.extra + ' ' + CUR) : ('Price covers ' + o.incl + ', +' + o.extra + ' ' + CUR + ' per extra guest');
      else if (o && o.perPerson) hint = ar ? 'السعر للشخص' : 'Price per guest';
      if (mx) hint += (hint ? (ar ? ' · ' : ' · ') : '') + (ar ? 'الحد الأقصى ' + mx : 'Max ' + mx);
      $('.bp-hint', guestsField).textContent = hint;
    }
    // hours
    if (hoursField) {
      var hourly = !!(t && (t.hourly || (p && p.hourly)));
      hoursField.hidden = !hourly;
      if (hourly) {
        var r = hoursRange(t, p);
        var step = r.half ? 0.5 : 1;
        if (state.hours < r.min) state.hours = r.min;
        if (state.hours > r.max) state.hours = r.max;
        if (!r.half) state.hours = Math.max(r.min, Math.round(state.hours));
        setStepper(hoursField, state.hours, r.min, r.max, step, hoursLabel(state.hours));
        $('.bp-hint', hoursField).textContent = ar
          ? ('من ' + hoursLabel(r.min) + ' إلى ' + r.max + ' ساعات')
          : (hoursLabel(r.min) + ' to ' + r.max + ' hours');
      }
    }
    // add-ons
    $$('.bp-addon-wrap', form).forEach(function (w) {
      var a = addonsById[w.dataset.addon];
      var ok = addonApplies(a, t);
      w.hidden = !ok;
      var cb = $('input', w);
      if (!ok && cb.checked) cb.checked = false;
      w.classList.toggle('is-on', cb.checked);
      var q = $('[data-qty-for]', w);
      if (q) {
        var v = state.qty[a.id] || a.minQty || 1;
        state.qty[a.id] = v;
        setStepper(q, v, a.minQty || 1, a.maxQty || 12, 1);
      }
    });
    if (addonStep) addonStep.hidden = !$$('.bp-addon-wrap', form).some(function (w) { return !w.hidden; });
    syncParty(t);
    // number only the steps that are showing (1, 2, 3… with no gaps)
    var n = 0;
    $$('.bp-step', form).forEach(function (st) { if (!st.hidden) { var num = $('.bp-num', st); if (num) num.textContent = ++n; } });

    renderSlots(t, p);
    render(t, p);
  }

  function render(t, p) {
    var lines = [], total = 0, onRequest = false, pending = false, chosen = [], addonParams = [], answers = partyAnswers(t);
    var d = day();
    // trip and package cards show the price for the chosen day
    $$('.bp-card-price[data-we]', form).forEach(function (el) { el.textContent = d === 'weekend' ? el.dataset.we : el.dataset.wd; });
    var dateVal = dateIn ? dateIn.value : '';
    var guests = state.guests || 1;
    if (t) {
      var hourly = t.hourly || (p && p.hourly);
      var tp = tripPrice(t, p, guests, d, state.hours);
      var label = t.name + (p ? ' — ' + p.name : '') + (hourly ? ' (' + hoursLabel(state.hours) + ' ' + (ar ? (state.hours > 2 && state.hours < 11 ? 'ساعات' : 'ساعة') : 'h') + ')' : '');
      if (tp == null) { onRequest = true; lines.push([label, ar ? 'عند الطلب' : 'On request']); }
      else { total += tp; lines.push([label, fmt(tp)]); }
      if (dateVal) lines.push([ar ? 'التاريخ' : 'Date', dateLabel(dateVal)]);
      if (dateVal && state.startMin != null) lines.push([ar ? 'الوقت' : 'Time', fmtWindow(state.startMin, currentDurationHours(t, p))]);
      if ($('input[name="day"]', form)) lines.push([ar ? 'السعر' : 'Rate', d === 'weekend' ? (ar ? 'سعر الويكند' : 'Weekend rate') : (ar ? 'سعر وسط الأسبوع' : 'Weekday rate')]);
      if (D.cap || D.seats) lines.push([D.seats ? (ar ? 'عدد المقاعد' : 'Seats') : (ar ? 'عدد الأشخاص' : 'Guests'), String(guests)]);
      $$('.bp-addon-wrap', form).forEach(function (w) {
        if (w.hidden) return;
        var cb = $('input', w);
        if (!cb.checked) return;
        var a = addonsById[w.dataset.addon];
        if (a.quote || (a.id === 'dinner' && specialDinner(t))) { pending = true; lines.push([a.name, a.quote && !isParty(t) ? (ar ? 'عند الطلب' : 'On request') : (ar ? 'تحددها الإدارة' : 'Set by management')]); chosen.push(a.name); addonParams.push(a.id); return; }
        var n = a.unit === 'person' ? guests : a.unit === 'hour' ? state.qty[a.id] : 1;
        var v = a.p * n;
        total += v;
        var nm = a.name + (n > 1 || a.unit === 'hour' ? ' × ' + n : '');
        lines.push([nm, '+' + fmt(v)]);
        chosen.push(nm);
        addonParams.push(a.id + (a.unit === 'hour' && n > 1 ? ':' + n : ''));
      });
      answers.forEach(function (q) { lines.push([q[0], q[1], true]); });
    }
    var ul = $('.bp-lines');
    ul.innerHTML = '';
    if (!t) {
      var li0 = document.createElement('li'); li0.className = 'bp-empty'; li0.textContent = ar ? 'اختر رحلة لعرض السعر' : 'Choose a trip to see the price'; ul.appendChild(li0);
    }
    var noteVal = notesIn ? notesIn.value.trim() : '';
    lines.forEach(function (l) {
      var li = document.createElement('li');
      if (l[2]) li.className = 'bp-line-note';
      var a = document.createElement('span'); a.textContent = l[0];
      var b = document.createElement('b'); b.textContent = l[1];
      li.appendChild(a); li.appendChild(b); ul.appendChild(li);
    });
    if (noteVal) {
      var liN = document.createElement('li'); liN.className = 'bp-line-note';
      var na = document.createElement('span'); na.textContent = ar ? 'ملاحظات' : 'Notes';
      var nb = document.createElement('b'); nb.textContent = noteVal;
      liN.appendChild(na); liN.appendChild(nb); ul.appendChild(liN);
    }
    var totalTxt = !t ? '—' : (onRequest && total === 0 ? (ar ? 'عند الطلب' : 'On request') : fmt(total) + (onRequest || pending ? ' +' : ''));
    $$('.bp-total-val').forEach(function (el) { el.textContent = totalTxt; });

    // WhatsApp message
    var date = dateVal ? dateLabel(dateVal) : '';
    var msg = [];
    msg.push(ar ? 'السلام عليكم، أرغب في حجز:' : 'Hello, I would like to book:');
    var nameVal = nameIn.value.trim(), phoneVal = phoneDigits();
    if (nameVal) msg.push((ar ? 'الاسم: ' : 'Name: ') + nameVal);
    if (phoneVal) msg.push((ar ? 'رقم الجوال: ' : 'Mobile: ') + phoneVal);
    msg.push((ar ? 'القارب: ' : 'Boat: ') + D.boat);
    if (t) msg.push((ar ? 'الرحلة: ' : 'Trip: ') + t.name + (p ? ' — ' + p.name : ''));
    if (t && (t.hourly || (p && p.hourly))) msg.push((ar ? 'المدة: ' : 'Duration: ') + hoursLabel(state.hours) + (ar ? ' ساعة' : ' h'));
    if (date) msg.push((ar ? 'التاريخ: ' : 'Date: ') + date);
    if (date && state.startMin != null && t) msg.push((ar ? 'الوقت: ' : 'Time: ') + fmtWindow(state.startMin, currentDurationHours(t, p)));
    if ($('input[name="day"]', form)) msg.push((ar ? 'اليوم: ' : 'Day: ') + (d === 'weekend' ? (ar ? 'ويكند' : 'Weekend') : (ar ? 'وسط الأسبوع' : 'Weekday')));
    if (D.cap || D.seats) msg.push((D.seats ? (ar ? 'عدد المقاعد: ' : 'Seats: ') : (ar ? 'عدد الأشخاص: ' : 'Guests: ')) + guests);
    if (chosen.length) msg.push((ar ? 'الإضافات: ' : 'Add-ons: ') + chosen.join(ar ? '، ' : ', '));
    answers.forEach(function (q) { msg.push(q[0] + ': ' + q[1]); });
    if (noteVal) msg.push((ar ? 'ملاحظات: ' : 'Notes: ') + noteVal);
    if (t) msg.push((ar ? 'الإجمالي التقديري: ' : 'Estimated total: ') + totalTxt + (pending ? (ar ? ' تكلفة الطلب الخاص' : ' cost of the special request') : ''));
    msg.push(D.url);
    // Always add the team link. If the customer left the date or time empty, the team fills it in there.
    if (t && D.slug) {
      var durH = currentDurationHours(t, p);
      var qp = ['b=' + encodeURIComponent(D.slug)];
      if (dateVal) qp.push('d=' + encodeURIComponent(dateVal));
      if (dateVal && state.startMin != null) qp.push('s=' + encodeURIComponent(fmtHHMM(state.startMin)));
      qp.push('h=' + encodeURIComponent(String(durH)), 'tr=' + encodeURIComponent(t.id));
      if (p) qp.push('pk=' + encodeURIComponent(p.id));
      if ($('input[name="day"]', form)) qp.push('dy=' + (d === 'weekend' ? 'we' : 'wd'));
      if (D.cap || D.seats) qp.push('g=' + encodeURIComponent(String(guests)));
      if (addonParams.length) qp.push('ad=' + encodeURIComponent(addonParams.join(',')));
      if (total > 0 && !onRequest) qp.push('p=' + encodeURIComponent(String(Math.round(total))));
      if (nameVal) qp.push('n=' + encodeURIComponent(nameVal));
      if (phoneVal) qp.push('ph=' + encodeURIComponent(phoneVal));
      answers.forEach(function (q) { qp.push(q[2] + '=' + encodeURIComponent(q[3])); });
      if (noteVal) qp.push('nt=' + encodeURIComponent(noteVal.slice(0, 200)));
      var calUrl = 'https://bookorca.com/api/cal?' + qp.join('&');
      msg.push('');
      msg.push(teamLabel + calUrl);
    }
    var href = 'https://wa.me/966568390147?text=' + encodeURIComponent(msg.join('\n'));
    $$('.bp-wa').forEach(function (a) { a.href = href; });
    syncBar();
  }

  // The other "book now" buttons on the page (header, footer bar) name this boat too.
  if (D.slug) {
    var quick = [ar ? 'السلام عليكم، أرغب في حجز:' : 'Hello, I would like to book:', (ar ? 'القارب: ' : 'Boat: ') + D.boat, D.url, '', teamLabel + 'https://bookorca.com/api/cal?b=' + encodeURIComponent(D.slug)].join('\n');
    $$('a[href^="https://wa.me/966568390147"]').forEach(function (a) {
      if (!a.matches('.bp-wa, .social-icon, .contact-link')) a.href = 'https://wa.me/966568390147?text=' + encodeURIComponent(quick);
    });
  }

  form.addEventListener('input', function (e) {
    if (!e.target.matches('textarea, input[type="text"], input[type="tel"]')) return;
    if (!errEl.hidden) showContactError(contactError());
    render(trip(), pkg(trip()));
  });
  form.addEventListener('change', function (e) {
    var el = e.target;
    if (el.type === 'checkbox' && el.checked && el.dataset.group) {
      $$('input[type="checkbox"][data-group="' + el.dataset.group + '"]', form).forEach(function (o) { if (o !== el) o.checked = false; });
    }
    sync();
  });
  form.addEventListener('click', function (e) {
    var partBtn = e.target.closest('.bp-part');
    if (partBtn) {
      state.part = +partBtn.dataset.part;
      renderSlots(trip(), pkg(trip()));
      var on = $('.bp-part.is-on', form); if (on) on.focus({ preventScroll: true });
      return;
    }
    var slotBtn = e.target.closest('.bp-slot');
    if (slotBtn && !slotBtn.disabled && slotBtn.dataset.min != null) {
      var m = +slotBtn.dataset.min;
      state.startMin = state.startMin === m ? null : m;
      sync();
      return;
    }
    var btn = e.target.closest('.bp-step-btn');
    if (!btn || btn.disabled) return;
    var dir = +btn.dataset.step;
    var holder = btn.closest('[data-field],[data-qty-for]');
    if (!holder) return;
    if (holder.dataset.field === 'guests') state.guests += dir;
    else if (holder.dataset.field === 'hours') {
      var t = trip(), r = hoursRange(t, pkg(t));
      state.hours += dir * (r.half ? 0.5 : 1);
    } else if (holder.dataset.qtyFor) state.qty[holder.dataset.qtyFor] = (state.qty[holder.dataset.qtyFor] || 1) + dir;
    sync();
  });
  // The date decides weekday/weekend by itself (Thursday, Friday and Saturday are the weekend).
  // Picking the other day by hand clears the date, so the two never disagree.
  function isWeekend(v) { var wd = new Date(v + 'T12:00:00').getDay(); return wd === 4 || wd === 5 || wd === 6; }
  function dateLabel(v) {
    var dt = new Date(v + 'T12:00:00');
    try { return dt.toLocaleDateString(ar ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return v; }
  }
  if (dateIn) {
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    dateIn.min = today.toISOString().slice(0, 10);
    var dayHint = document.createElement('small'); dayHint.className = 'bp-hint bp-day-hint';
    dateIn.parentNode.appendChild(dayHint);
    // Two weeks of days to tap, and the calendar for any other date (the same input, laid over the last tile).
    var loc = ar ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB';
    var dayRow = document.createElement('div'), dayList = document.createElement('div'), other = document.createElement('div');
    dayRow.className = 'bp-days'; dayList.className = 'bp-day-list'; other.className = 'bp-day bp-day-other';
    for (var di = 0; di < 14; di++) {
      var dd = new Date(dateIn.min + 'T12:00:00'); dd.setDate(dd.getDate() + di);
      var iso = dd.getFullYear() + '-' + ('0' + (dd.getMonth() + 1)).slice(-2) + '-' + ('0' + dd.getDate()).slice(-2);
      var db = document.createElement('button');
      db.type = 'button'; db.className = 'bp-day'; db.dataset.date = iso;
      db.setAttribute('aria-label', dateLabel(iso));
      [['span', di === 0 ? (ar ? 'اليوم' : 'Today') : dd.toLocaleDateString(loc, { weekday: ar ? 'long' : 'short' })],
       ['strong', String(dd.getDate())],
       ['span', dd.toLocaleDateString(loc, { month: ar ? 'long' : 'short' })]].forEach(function (x) {
        var n = document.createElement(x[0]); n.textContent = x[1]; db.appendChild(n);
      });
      dayList.appendChild(db);
    }
    var otherTxt = document.createElement('span');
    otherTxt.className = 'bp-day-txt';
    dateIn.parentNode.insertBefore(dayRow, dateIn);
    other.appendChild(otherTxt); other.appendChild(dateIn);
    dayRow.appendChild(dayList); dayRow.appendChild(other);
    dayList.addEventListener('click', function (e) {
      var b = e.target.closest('.bp-day');
      if (!b) return;
      dateIn.value = b.dataset.date;
      onDate();
    });
    dateIn.addEventListener('click', function () { try { dateIn.showPicker(); } catch (e) { /* the browser opens it by itself */ } });
    var markDay = function () {
      var hit = null;
      $$('.bp-day', dayList).forEach(function (b) {
        var on = b.dataset.date === dateIn.value;
        b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on));
        if (on) hit = b;
      });
      var far = dateIn.value && !hit;
      other.classList.toggle('is-on', !!far);
      otherTxt.textContent = far ? new Date(dateIn.value + 'T12:00:00').toLocaleDateString(loc, { day: 'numeric', month: 'long' }) : (ar ? 'تاريخ آخر' : 'Other date');
      if (hit) {
        var a = hit.getBoundingClientRect(), z = dayList.getBoundingClientRect();
        if (a.left < z.left || a.right > z.right) dayList.scrollLeft += a.left + a.width / 2 - z.left - z.width / 2;
      }
    };
    markDay();
    var onDate = function () {
      var seg = $$('input[name="day"]', form);
      if (dateIn.value && dateIn.value < dateIn.min) dateIn.value = dateIn.min;
      if (dateIn.value) {
        var we = isWeekend(dateIn.value);
        seg.forEach(function (r) { r.checked = r.value === (we ? 'weekend' : 'weekday'); });
        var nm = new Date(dateIn.value + 'T12:00:00').toLocaleDateString(ar ? 'ar-SA' : 'en-GB', { weekday: 'long' });
        dayHint.textContent = seg.length ? nm + ' · ' + (we ? (ar ? 'يُحتسب سعر الويكند' : 'weekend rate applies') : (ar ? 'يُحتسب سعر وسط الأسبوع' : 'weekday rate applies')) : nm;
        dayHint.classList.toggle('is-we', we && seg.length > 0);
        fetchAvailability(dateIn.value);
      } else { dayHint.textContent = ''; state.startMin = null; }
      markDay();
      sync();
    };
    dateIn.addEventListener('input', onDate);
    dateIn.addEventListener('change', onDate);
    $$('input[name="day"]', form).forEach(function (r) {
      r.addEventListener('change', function () {
        if (dateIn.value && isWeekend(dateIn.value) !== (r.value === 'weekend')) { dateIn.value = ''; dayHint.textContent = ''; markDay(); }
      });
    });
  }

  // Phone bar: there from the start, hidden once the summary's own button is reached.
  var bar = $('.bp-mbar'), summary = $('.bp-summary');
  if (bar && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var x = es[es.length - 1];
      bar.classList.toggle('is-on', !x.isIntersecting && x.boundingClientRect.top > 0);
    }, { rootMargin: '0px 0px -70px 0px' }).observe($('.bp-wa', summary));
    new IntersectionObserver(function (es) {
      var x = es[es.length - 1];
      bookSeen = x.isIntersecting || x.boundingClientRect.top < 0;
      syncBar();
    }, { rootMargin: '0px 0px -45% 0px' }).observe(book);
  } else bookSeen = true;

  // The home-page calculator sends party bookings here: /boats/<slug>?trip=party#bp-book
  // The home-page search adds the date and guests: ?trip=creek&date=2027-01-05&guests=6#bp-book
  var asked = new URLSearchParams(location.search), wanted = asked.get('trip');
  $$('input[name="trip"]', form).forEach(function (r) { if (r.value === wanted) r.checked = true; });
  if (guestsField && +asked.get('guests') > 0) state.guests = Math.round(+asked.get('guests'));
  var askedDate = asked.get('date') || '';
  if (dateIn && /^\d{4}-\d\d-\d\d$/.test(askedDate) && askedDate >= dateIn.min) { dateIn.value = askedDate; onDate(); }

  sync();
})();
