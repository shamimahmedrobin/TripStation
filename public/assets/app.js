/* Trip Station — shared store + i18n + renderers (vanilla, no framework).
   Data lives in localStorage so Admin changes reflect instantly on public
   pages in the same browser (incl. other tabs via the storage event).
   For multi-device production sync, connect Supabase — see README + supabase/schema.sql. */
(function () {
  'use strict';
  var BASE = (document.body && document.body.dataset.base) || '/';
  var KEY = 'tripstation.v1';
  var lang = 'en'; // Default English on a new visit; choice kept only for this browsing session.
  try { if (sessionStorage.getItem('ts-lang') === 'bn') lang = 'bn'; } catch (e) {}

  var SEED = {
    seedVersion: 3,
    events: [
      { id: 'ev-jaflong-jan27', title: 'Jaflong & Sada Pathor Day Tour', titleBn: 'জাফলং ও সাদা পাথর ডে ট্যুর', date: '2027-01-09', place: 'Jaflong + Sada Pathor, Sylhet', price: 2499, seats: 40, status: 'active', desc: 'Crystal-clear Piyain river, stone hills and the white stones of Sada Pathor — with transport, lunch and guide included.', descBn: 'স্বচ্ছ পিয়াইন নদী, পাথরের পাহাড় আর সাদা পাথর — পরিবহন, দুপুরের খাবার ও গাইডসহ।' },
      { id: 'ev-sreemangal-jan27', title: 'Sreemangal Tea Garden Escape', titleBn: 'শ্রীমঙ্গল চা বাগান ভ্রমণ', date: '2027-01-23', place: 'Sreemangal, Moulvibazar', price: 2999, seats: 35, status: 'active', desc: 'Rolling tea gardens, Lawachara rainforest and seven-layer tea — the tea capital of Bangladesh in one beautiful day.', descBn: 'সবুজ চা বাগান, লাউয়াছড়া বন আর সাত রঙের চা — একদিনেই চায়ের রাজধানী।' },
      { id: 'ev-ratargul-feb27', title: 'Ratargul Swamp Forest & Lalakhal', titleBn: 'রাতারগুল ও লালাখাল ভ্রমণ', date: '2027-02-13', place: 'Ratargul + Lalakhal, Sylhet', price: 2799, seats: 30, status: 'active', desc: 'Boat through the only freshwater swamp forest in Bangladesh, then swim in the emerald water of Lalakhal.', descBn: 'বাংলাদেশের একমাত্র জলাবন রাতারগুলে নৌকা ভ্রমণ, তারপর লালাখালের সবুজ পানিতে সাঁতার।' },
      { id: 'ev-cox-mar27', title: "Cox's Bazar 3 Days / 2 Nights", titleBn: 'কক্সবাজার ৩ দিন / ২ রাত', date: '2027-03-06', place: "Cox's Bazar", price: 8999, seats: 50, status: 'active', desc: 'The world\u2019s longest natural sea beach: hotel, breakfast, Marine Drive, Himchari and Inani included.', descBn: 'বিশ্বের দীর্ঘতম সমুদ্র সৈকত: হোটেল, সকালের নাস্তা, মেরিন ড্রাইভ, হিমছড়ি ও ইনানীসহ।' },
      { id: 'ev-shapla-dec26', title: 'Shapla Bil Sunrise Trip', titleBn: 'শাপলা বিল সূর্যোদয় ভ্রমণ', date: '2026-12-05', place: 'Shapla Bil, Sylhet', price: 1499, seats: 25, status: 'active', desc: 'A dawn boat ride over a lake covered in red water lilies.', descBn: 'লাল শাপলায় ঢাকা বিলে ভোরের নৌকা ভ্রমণ।' }
    ],
    employees: [
      { id: 'TS-001', name: 'Sazzadur Rahman Shihab', role: 'Event Team', blood: 'B+', phone: '+880 1302-937127', validity: '2027-12-31', hidden: false }
    ],
    bookings: []
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) { save(clone(SEED)); return clone(SEED); }
      var d = JSON.parse(raw);
      if (!d.events || !d.employees || !d.bookings) throw 0;
      if (d.seedVersion !== SEED.seedVersion) {
        // Seed updated: refresh seed events/employees, keep bookings + admin-added records.
        var seedIds = SEED.events.map(function (e) { return e.id; });
        d.events = SEED.events.concat(d.events.filter(function (e) { return seedIds.indexOf(e.id) < 0 && e.id !== 'ev-winter-dec26'; }));
        SEED.employees.forEach(function (se) { if (!d.employees.find(function (e) { return e.id === se.id; })) d.employees.push(se); });
        d.seedVersion = SEED.seedVersion; save(d);
      }
      return d;
    } catch (e) { return clone(SEED); }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var db = load();

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function L(en, bn) { return lang === 'bn' && bn ? bn : en; }
  function taka(n) { return '৳' + Number(n || 0).toLocaleString('en-IN'); }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function eventState(ev) {
    if (ev.status === 'cancelled') return 'cancelled';
    if (ev.date < todayStr()) return 'completed'; // auto-completed after the date passes
    return 'upcoming';
  }
  function fmtDate(s) {
    if (!s) return '';
    var d = new Date(s + 'T00:00:00');
    return isNaN(d) ? s : d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function toast(msg) {
    var t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 3400);
  }

  /* ---------- i18n ---------- */
  function applyLang() {
    document.querySelectorAll('[data-bn]').forEach(function (el) {
      if (el.dataset.en === undefined) el.dataset.en = el.textContent;
      el.textContent = lang === 'bn' ? el.dataset.bn : el.dataset.en;
    });
    document.querySelectorAll('[data-bn-ph]').forEach(function (el) {
      if (el.dataset.enPh === undefined) el.dataset.enPh = el.placeholder || '';
      el.placeholder = lang === 'bn' ? el.dataset.bnPh : el.dataset.enPh;
    });
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    document.querySelectorAll('.langbtn').forEach(function (b) {
      b.textContent = lang === 'bn' ? 'English' : 'বাংলা';
      b.setAttribute('aria-pressed', lang === 'bn' ? 'true' : 'false');
    });
    renderAll();
  }
  document.querySelectorAll('.langbtn').forEach(function (b) {
    b.addEventListener('click', function () { lang = lang === 'bn' ? 'en' : 'bn'; try { sessionStorage.setItem('ts-lang', lang); } catch (e) {} applyLang(); });
  });

  /* ---------- Mobile nav ---------- */
  var burger = document.querySelector('.burger'), navlinks = document.querySelector('.navlinks'), scrim = document.querySelector('.scrim');
  function closeNav() { document.body.classList.remove('nav-open'); if (navlinks) navlinks.classList.remove('open'); if (scrim) scrim.classList.remove('show'); if (burger) burger.setAttribute('aria-expanded', 'false'); }
  if (burger) burger.addEventListener('click', function () {
    var open = navlinks.classList.toggle('open'); document.body.classList.toggle('nav-open', open);
    if (scrim) scrim.classList.toggle('show', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  if (scrim) scrim.addEventListener('click', closeNav);
  document.querySelectorAll('.navclose,.navlinks a').forEach(function (el) { el.addEventListener('click', closeNav); });
  document.querySelectorAll('.sub-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var wrap = btn.closest('.has-sub'); var open = wrap.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  function bookedSeats(eventId) {
    return db.bookings.filter(function (b) { return b.status !== 'cancelled' && b.details && b.details.eventId === eventId; })
      .reduce(function (n, b) { return n + (parseInt(b.details.people, 10) || 1); }, 0);
  }
  /* ---------- Public renderers ---------- */
  function eventCard(ev) {
    var st = eventState(ev);
    var badge = st === 'upcoming' ? '<span class="badge hot">★ ' + L('Upcoming', 'আসন্ন') + '</span>'
      : st === 'completed' ? '<span class="badge done">' + L('Completed', 'সম্পন্ন') + '</span>'
      : '<span class="badge cancel">' + L('Cancelled', 'বাতিল') + '</span>';
    var slugs = { 'ev-jaflong-jan27':'jaflong-sada-pathor-jan-2027', 'ev-sreemangal-jan27':'sreemangal-jan-2027', 'ev-ratargul-feb27':'ratargul-lalakhal-feb-2027', 'ev-cox-mar27':'coxs-bazar-mar-2027' };
    var cta = st === 'upcoming'
      ? '<a class="btn small" href="' + BASE + (slugs[ev.id] ? 'event/' + slugs[ev.id] : 'booking?type=event&event=' + encodeURIComponent(ev.id)) + '">' + L('Book this tour', 'বুক করুন') + '</a>'
      : '<span class="muted small">' + (st === 'completed' ? L('This tour has finished.', 'এই ট্যুর শেষ হয়েছে।') : L('This event was cancelled. Please contact us for a refund / new date.', 'এই ইভেন্ট বাতিল হয়েছে। রিফান্ড / নতুন তারিখের জন্য যোগাযোগ করুন।')) + '</span>';
    return '<article class="card event-card ' + st + '">' + badge +
      '<h3>' + esc(L(ev.title, ev.titleBn)) + '</h3>' +
      '<p class="muted">📅 ' + fmtDate(ev.date) + ' · 📍 ' + esc(ev.place) + '</p>' +
      '<p>' + esc(L(ev.desc, ev.descBn)) + '</p>' +
      '<p><span class="price">' + taka(ev.price) + '</span> <span class="muted small">/ ' + L('person', 'জন') + ' · ' + Math.max(0, (ev.seats||0) - bookedSeats(ev.id)) + ' ' + L('seats left', 'আসন বাকি') + '</span></p>' + cta + '</article>';
  }
  function renderEvents() {
    document.querySelectorAll('[data-events]').forEach(function (box) {
      var kind = box.dataset.events;
      var list = db.events.filter(function (ev) { return kind === 'all' || eventState(ev) === kind; })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      if (kind === 'completed' || kind === 'cancelled') list.reverse();
      var limit = parseInt(box.dataset.limit || '0', 10);
      if (limit) list = list.slice(0, limit);
      box.innerHTML = list.length ? list.map(eventCard).join('')
        : '<p class="muted">' + L('No events here yet — check back soon.', 'এখানে এখনো কোনো ইভেন্ট নেই — শীঘ্রই আবার দেখুন।') + '</p>';
    });
  }
  function initials(name) { return name.split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  function employeeCard(e, verified) {
    return '<article class="card' + (verified ? ' verify-ok' : '') + '" style="text-align:center">' +
      '<div class="avatar" style="margin:0 auto">' + esc(initials(e.name)) + '</div>' +
      '<h3>' + esc(e.name) + '</h3>' +
      (verified ? '<p><span class="badge up">✔ ' + L('Verified Employee', 'যাচাইকৃত কর্মী') + '</span></p>' : '') +
      '<p class="muted">' + esc(e.role) + '<br>' + L('Employee ID', 'কর্মী আইডি') + ': <strong>' + esc(e.id) + '</strong><br>' +
      L('Blood Group', 'রক্তের গ্রুপ') + ': ' + esc(e.blood || '—') + '<br>' +
      L('Valid until', 'মেয়াদ') + ': ' + fmtDate(e.validity) + '<br>📞 <a href="tel:' + esc(e.phone.replace(/\s/g, '')) + '">' + esc(e.phone) + '</a></p></article>';
  }
  function renderEmployees() {
    document.querySelectorAll('[data-employees]').forEach(function (box) {
      var list = db.employees.filter(function (e) { return !e.hidden; }); // hidden = never public
      box.innerHTML = list.length ? list.map(function (e) { return employeeCard(e, false); }).join('')
        : '<p class="muted">' + L('No public employee profiles.', 'কোনো প্রকাশ্য কর্মী প্রোফাইল নেই।') + '</p>';
    });
    var result = document.querySelector('[data-verify-result]');
    if (result && result.dataset.query) verify(result.dataset.query, true);
  }
  function verify(q, silent) {
    var result = document.querySelector('[data-verify-result]');
    if (!result) return;
    q = String(q || '').trim().toUpperCase();
    result.dataset.query = q;
    if (!q) { result.innerHTML = ''; return; }
    var e = db.employees.find(function (x) { return !x.hidden && x.id.toUpperCase() === q; });
    var expired = e && e.validity && e.validity < todayStr();
    result.innerHTML = expired
      ? '<div class="error" role="alert">⚠ ' + L('This employee ID expired on ', 'এই কর্মী আইডির মেয়াদ শেষ হয়েছে ') + '<strong>' + fmtDate(e.validity) + '</strong>. ' +
        L('Do not pay this person. Call our hotline +880 1960-174034 to confirm.', 'এই ব্যক্তিকে টাকা দেবেন না। নিশ্চিত হতে হটলাইনে কল করুন: +880 1960-174034') + '</div>'
      : e
      ? '<div class="grid" style="max-width:420px;margin:1rem auto">' + employeeCard(e, true) + '</div>'
      : '<div class="error" role="alert">✖ ' + L('No verified employee found with ID ', 'এই আইডির কোনো যাচাইকৃত কর্মী পাওয়া যায়নি: ') + '<strong>' + esc(q) + '</strong>. ' +
        L('If someone shows you this ID card, please call our hotline +880 1960-174034 before paying anything.', 'কেউ এই আইডি কার্ড দেখালে টাকা দেওয়ার আগে আমাদের হটলাইনে কল করুন: +880 1960-174034') + '</div>';
    if (!silent) result.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  var vForm = document.querySelector('[data-verify-form]');
  if (vForm) {
    vForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = vForm.querySelector('input').value;
      history.replaceState(null, '', location.pathname + '?id=' + encodeURIComponent(q.trim()));
      verify(q);
    });
    var qid = new URLSearchParams(location.search).get('id');
    if (qid) { vForm.querySelector('input').value = qid; verify(qid, true); }
  }

  /* ---------- Booking ---------- */
  function estimate(form) {
    var sel = form.querySelector('[data-package]');
    var base = sel ? parseFloat(sel.selectedOptions[0].dataset.price || '0') : parseFloat(form.dataset.base || '0');
    var total = base;
    form.querySelectorAll('[data-mult]').forEach(function (inp) { total *= Math.max(1, parseFloat(inp.value) || 1); });
    return Math.round(total);
  }
  document.querySelectorAll('form[data-booking]').forEach(function (form) {
    var out = form.querySelector('[data-estimate]');
    function refresh() { if (out) out.textContent = taka(estimate(form)); }
    form.addEventListener('input', refresh); form.addEventListener('change', refresh); refresh();

    // Pre-select event from /booking?type=event&event=ID
    var params = new URLSearchParams(location.search);
    if (params.get('event')) {
      var evSel = form.querySelector('[data-event-select]');
      if (evSel) { evSel.value = params.get('event'); evSel.dispatchEvent(new Event('change')); }
    }
    // Date guards: no past travel dates
    form.querySelectorAll('input[type="date"]').forEach(function (d) { d.min = todayStr(); });
    if (form.dataset.eventDate) { var dd = form.querySelector('input[name="date"]'); if (dd) dd.value = form.dataset.eventDate; }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      if (btn && btn.disabled) return;
      var phone = String(new FormData(form).get('phone') || '').replace(/[\s-]/g, '');
      if (!/^(\+?880|0)1[3-9]\d{8}$/.test(phone)) { toast(L('Please enter a valid Bangladeshi mobile number (01XXXXXXXXX).', 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।')); return; }
      var dateVal = new FormData(form).get('date');
      if (dateVal && dateVal < todayStr()) { toast(L('Travel date cannot be in the past.', 'ভ্রমণের তারিখ অতীতে হতে পারে না।')); return; }
      var ret = form.querySelector('input[name="returnDate"]');
      if (ret && ret.value && dateVal && ret.value < dateVal) { toast(L('Return date cannot be before the departure date.', 'ফেরার তারিখ যাওয়ার তারিখের আগে হতে পারে না।')); return; }
      var evSel0 = form.querySelector('[data-event-select]');
      var fixedId = form.dataset.eventId;
      if ((evSel0 && evSel0.value) || fixedId) {
        var evObj = db.events.find(function (x) { return x.id === (fixedId || evSel0.value); });
        var people = parseInt((form.querySelector('input[name="people"]') || {}).value, 10) || 1;
        if (evObj && evObj.seats && bookedSeats(evObj.id) + people > evObj.seats) {
          toast(L('Not enough seats left for this event. Please call +880 1960-174034.', 'এই ইভেন্টে যথেষ্ট আসন বাকি নেই। কল করুন +880 1960-174034।')); return;
        }
      }
      if (btn) { btn.disabled = true; setTimeout(function () { btn.disabled = false; }, 3000); }
      var fd = new FormData(form), details = {};
      fd.forEach(function (v, k) { if (['name', 'phone', 'email', 'date', 'payment'].indexOf(k) < 0) details[k] = v; });
      var sel = form.querySelector('[data-package]');
      if (sel) details.package = sel.selectedOptions[0].textContent.trim();
      if (form.dataset.eventId) { details.eventId = form.dataset.eventId; details.event = (form.dataset.eventTitle || '') + ' (' + (form.dataset.eventDate || '') + ')'; }
      var evSel = form.querySelector('[data-event-select]');
      if (evSel && evSel.value) {
        var found = db.events.find(function (x) { return x.id === evSel.value; });
        if (found) { details.event = found.title + ' (' + found.date + ')'; details.eventId = found.id; }
      }
      var ref = 'TS-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      var booking = {
        ref: ref, type: form.dataset.booking, name: fd.get('name'), phone: fd.get('phone'),
        email: fd.get('email') || '', date: fd.get('date') || '', payment: fd.get('payment') || 'cash',
        details: details, estimate: estimate(form), status: 'pending',
        createdAt: new Date().toISOString()
      };
      db.bookings.unshift(booking); save(db); renderAll();
      var done = form.parentElement.querySelector('[data-booking-done]');
      if (done) {
        done.hidden = false;
        done.innerHTML = '<h3>🎉 ' + L('Booking received!', 'বুকিং গৃহীত হয়েছে!') + '</h3>' +
          '<p>' + L('Your booking reference is', 'আপনার বুকিং রেফারেন্স') + ' <strong style="font-size:1.3rem">' + ref + '</strong></p>' +
          '<p>' + L('Estimated total:', 'আনুমানিক মোট:') + ' <strong>' + taka(booking.estimate) + '</strong> · ' +
          L('Payment:', 'পেমেন্ট:') + ' ' + esc(booking.payment) + '</p>' +
          '<p class="small">' + L('Our team will call you shortly to confirm. For urgent help: hotline +880 1960-174034 / WhatsApp +880 1805-048402. Keep your reference safe — you can look it up any time on the Booking page.', 'আমাদের টিম শীঘ্রই কল করে নিশ্চিত করবে। জরুরি প্রয়োজনে: হটলাইন +880 1960-174034 / WhatsApp +880 1805-048402। রেফারেন্সটি সংরক্ষণ করুন — Booking পেজে যেকোনো সময় দেখতে পারবেন।') + '</p>';
        done.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      toast(L('Booking saved: ', 'বুকিং সংরক্ষিত: ') + ref);
      form.reset(); refresh();
    });
  });
  // Fill event dropdowns (upcoming only) + package price sync
  function fillEventSelects() {
    document.querySelectorAll('[data-event-select]').forEach(function (sel) {
      var cur = sel.value;
      sel.innerHTML = db.events.filter(function (e) { return eventState(e) === 'upcoming'; })
        .map(function (e) { return '<option value="' + esc(e.id) + '" data-price="' + e.price + '">' + esc(L(e.title, e.titleBn)) + ' — ' + fmtDate(e.date) + ' (' + taka(e.price) + ')</option>'; }).join('')
        || '<option value="" data-price="0">' + L('No upcoming events', 'কোনো আসন্ন ইভেন্ট নেই') + '</option>';
      var wanted = cur || new URLSearchParams(location.search).get('event');
      if (wanted) sel.value = wanted;
      var chosen = db.events.find(function (x) { return x.id === sel.value; });
      var dateField = sel.form && sel.form.querySelector('input[name="date"]');
      if (chosen && dateField) dateField.value = chosen.date;
      sel.dispatchEvent(new Event('change'));
    });
  }
  // Booking lookup
  var lookup = document.querySelector('[data-lookup-form]');
  if (lookup) lookup.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var q = lookup.querySelector('input').value.trim().toLowerCase();
    var box = document.querySelector('[data-lookup-result]');
    var hits = db.bookings.filter(function (b) { return b.ref.toLowerCase() === q || String(b.phone).replace(/\D/g, '').endsWith(q.replace(/\D/g, '')) && q.replace(/\D/g, '').length >= 6; });
    box.innerHTML = hits.length ? hits.map(function (b) {
      return '<div class="card" style="margin-top:1rem"><strong>' + esc(b.ref) + '</strong> · ' + esc(b.type) +
        ' <span class="badge ' + (b.status === 'confirmed' ? 'up' : b.status === 'cancelled' ? 'cancel' : 'pend') + '">' + esc(b.status) + '</span>' +
        '<p class="muted">' + esc(b.name) + ' · ' + esc(b.phone) + (b.date ? ' · 📅 ' + fmtDate(b.date) : '') + '<br>' +
        esc(Object.values(b.details || {}).filter(Boolean).join(' · ')) + '<br>' +
        L('Estimate:', 'আনুমানিক:') + ' <strong>' + taka(b.estimate) + '</strong> · ' + L('Payment:', 'পেমেন্ট:') + ' ' + esc(b.payment) + '</p></div>';
    }).join('') : '<div class="error" style="margin-top:1rem">' + L('No booking found. Check the reference, or call +880 1960-174034.', 'কোনো বুকিং পাওয়া যায়নি। রেফারেন্স যাচাই করুন, অথবা কল করুন +880 1960-174034।') + '</div>';
  });

  /* ---------- Admin ---------- */
  var adminRoot = document.querySelector('[data-admin]');
  function renderAdmin() {
    if (!adminRoot) return;
    var up = db.events.filter(function (e) { return eventState(e) === 'upcoming'; }).length;
    var set = function (k, v) { var el = adminRoot.querySelector('[data-stat="' + k + '"]'); if (el) el.textContent = v; };
    set('bookings', db.bookings.length);
    set('pending', db.bookings.filter(function (b) { return b.status === 'pending'; }).length);
    set('events', up);
    set('employees', db.employees.filter(function (e) { return !e.hidden; }).length + ' / ' + db.employees.length);
    set('revenue', taka(db.bookings.filter(function (b) { return b.status === 'confirmed' || b.status === 'completed'; }).reduce(function (s, b) { return s + (b.estimate || 0); }, 0)));

    var bt = adminRoot.querySelector('[data-admin-bookings]');
    var q = ((adminRoot.querySelector('[data-booking-search]') || {}).value || '').toLowerCase();
    var shown = db.bookings.map(function (b, i) { return { b: b, i: i }; })
      .filter(function (x) { return !q || (x.b.ref + ' ' + x.b.name + ' ' + x.b.phone).toLowerCase().indexOf(q) >= 0; });
    if (bt) bt.innerHTML = shown.length ? shown.map(function (x) { var b = x.b, i = x.i;
      return '<tr><td><strong>' + esc(b.ref) + '</strong><br><span class="muted small">' + esc(b.type) + '</span></td>' +
        '<td>' + esc(b.name) + '<br><a href="tel:' + esc(String(b.phone).replace(/\s/g, '')) + '">' + esc(b.phone) + '</a>' + (b.email ? '<br>' + esc(b.email) : '') + '</td>' +
        '<td>' + (b.date ? fmtDate(b.date) + '<br>' : '') + '<span class="small">' + esc(Object.values(b.details || {}).filter(Boolean).join(' · ')) + '</span></td>' +
        '<td>' + taka(b.estimate) + '<br><span class="muted small">' + esc(b.payment) + '</span></td>' +
        '<td><select data-booking-status="' + i + '" aria-label="Status">' +
        ['pending', 'confirmed', 'completed', 'cancelled'].map(function (s) { return '<option' + (b.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
        '</select></td><td><button class="btn small danger" data-booking-del="' + i + '">Delete</button></td></tr>';
    }).join('') : '<tr><td colspan="6" class="muted">No bookings found.</td></tr>';

    var et = adminRoot.querySelector('[data-admin-events]');
    if (et) et.innerHTML = db.events.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (e) {
      var st = eventState(e);
      return '<tr><td><strong>' + esc(e.title) + '</strong><br><span class="muted small">' + esc(e.place) + '</span></td>' +
        '<td>' + fmtDate(e.date) + '</td><td>' + taka(e.price) + '</td>' +
        '<td><span class="badge ' + (st === 'upcoming' ? 'hot' : st === 'completed' ? 'done' : 'cancel') + '">' + st + '</span>' +
        (st === 'completed' && e.status !== 'cancelled' ? '<br><span class="small muted">auto-completed</span>' : '') + '</td>' +
        '<td><div class="actions"><button class="btn small ghost" data-event-edit="' + esc(e.id) + '">Edit</button>' +
        (e.status === 'cancelled'
          ? '<button class="btn small blue" data-event-restore="' + esc(e.id) + '">Restore</button>'
          : '<button class="btn small" data-event-cancel="' + esc(e.id) + '">Mark Cancelled</button>') +
        '<button class="btn small danger" data-event-del="' + esc(e.id) + '">Delete</button></div></td></tr>';
    }).join('') || '<tr><td colspan="5" class="muted">No events.</td></tr>';

    var pt = adminRoot.querySelector('[data-admin-employees]');
    if (pt) pt.innerHTML = db.employees.map(function (e) {
      return '<tr><td><strong>' + esc(e.name) + '</strong><br><span class="muted small">' + esc(e.id) + '</span></td>' +
        '<td>' + esc(e.role) + '</td><td>' + esc(e.blood || '—') + '</td><td>' + esc(e.phone) + '</td><td>' + fmtDate(e.validity) + '</td>' +
        '<td>' + (e.hidden ? '<span class="badge hiddenb">Hidden</span>' : '<span class="badge up">Visible</span>') + '</td>' +
        '<td><div class="actions"><button class="btn small ghost" data-emp-edit="' + esc(e.id) + '">Edit</button>' +
        '<button class="btn small blue" data-emp-toggle="' + esc(e.id) + '">' + (e.hidden ? 'Show' : 'Hide') + '</button>' +
        '<button class="btn small danger" data-emp-del="' + esc(e.id) + '">Delete</button></div></td></tr>';
    }).join('') || '<tr><td colspan="7" class="muted">No employees.</td></tr>';
  }
  if (adminRoot) {
    // Panel switching + mobile sidebar
    var side = adminRoot.querySelector('.admin-side');
    adminRoot.querySelectorAll('[data-panel-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        adminRoot.querySelectorAll('[data-panel-btn]').forEach(function (b) { b.setAttribute('aria-selected', b === btn ? 'true' : 'false'); });
        adminRoot.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== btn.dataset.panelBtn; });
        if (side) side.classList.remove('open');
      });
    });
    var ab = adminRoot.querySelector('.admin-burger');
    if (ab && side) ab.addEventListener('click', function () { side.classList.toggle('open'); });

    adminRoot.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t) return;
      var d = t.dataset, changed = true;
      if (d.bookingDel !== undefined) { if (confirm('Delete this booking?')) db.bookings.splice(+d.bookingDel, 1); else changed = false; }
      else if (d.eventCancel) { var e1 = db.events.find(function (x) { return x.id === d.eventCancel; }); if (e1 && confirm('Mark "' + e1.title + '" as Cancelled? It will show as Cancelled on the public site.')) e1.status = 'cancelled'; else changed = false; }
      else if (d.eventRestore) { var e2 = db.events.find(function (x) { return x.id === d.eventRestore; }); if (e2) e2.status = 'active'; }
      else if (d.eventDel) { if (confirm('Delete this event permanently?')) db.events = db.events.filter(function (x) { return x.id !== d.eventDel; }); else changed = false; }
      else if (d.eventEdit) { fillEventForm(d.eventEdit); changed = false; }
      else if (d.empToggle) { var p1 = db.employees.find(function (x) { return x.id === d.empToggle; }); if (p1) p1.hidden = !p1.hidden; }
      else if (d.empDel) { if (confirm('Delete this employee profile? Their ID will no longer verify.')) db.employees = db.employees.filter(function (x) { return x.id !== d.empDel; }); else changed = false; }
      else if (d.empEdit) { fillEmpForm(d.empEdit); changed = false; }
      else if (d.resetData !== undefined) { if (confirm('Reset all data to the original seed? Bookings will be cleared.')) db = clone(SEED); else changed = false; }
      else changed = false;
      if (changed) { save(db); renderAll(); toast('Saved — public pages updated instantly.'); }
    });
    adminRoot.addEventListener('change', function (ev) {
      var i = ev.target.dataset && ev.target.dataset.bookingStatus;
      if (i !== undefined) { db.bookings[+i].status = ev.target.value; save(db); renderAll(); toast('Booking status updated.'); }
    });

    var searchBox = adminRoot.querySelector('[data-booking-search]');
    if (searchBox) searchBox.addEventListener('input', renderAdmin);
    var exportBtn = adminRoot.querySelector('[data-export-csv]');
    if (exportBtn) exportBtn.addEventListener('click', function () {
      var rows = [['Reference','Type','Name','Phone','Email','Date','Estimate','Payment','Status','Details']]
        .concat(db.bookings.map(function (b) { return [b.ref,b.type,b.name,b.phone,b.email||'',b.date||'',b.estimate,b.payment,b.status,
          Object.values(b.details || {}).filter(Boolean).join(' · ')]; }));
      var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
      a.download = 'tripstation-bookings.csv'; a.click(); URL.revokeObjectURL(a.href);
    });
    function fillEventForm(id) {
      var e = db.events.find(function (x) { return x.id === id; }); if (!e) return;
      var f = adminRoot.querySelector('[data-event-form]');
      ['id', 'title', 'titleBn', 'date', 'place', 'price', 'seats', 'desc', 'descBn'].forEach(function (k) { if (f.elements[k]) f.elements[k].value = e[k] == null ? '' : e[k]; });
      f.scrollIntoView({ behavior: 'smooth' }); toast('Editing event — change and save.');
    }
    function fillEmpForm(id) {
      var e = db.employees.find(function (x) { return x.id === id; }); if (!e) return;
      var f = adminRoot.querySelector('[data-emp-form]');
      ['id', 'name', 'role', 'blood', 'phone', 'validity'].forEach(function (k) { if (f.elements[k]) f.elements[k].value = e[k] == null ? '' : e[k]; });
      f.elements.hidden.checked = !!e.hidden;
      f.scrollIntoView({ behavior: 'smooth' }); toast('Editing employee — change and save.');
    }
    var ef = adminRoot.querySelector('[data-event-form]');
    if (ef) ef.addEventListener('submit', function (ev) {
      ev.preventDefault(); var fd = new FormData(ef);
      var id = (fd.get('id') || '').trim() || 'ev-' + Date.now().toString(36);
      var existing = db.events.find(function (x) { return x.id === id; });
      var rec = { id: id, title: fd.get('title'), titleBn: fd.get('titleBn') || '', date: fd.get('date'), place: fd.get('place'),
        price: +fd.get('price') || 0, seats: +fd.get('seats') || 0, desc: fd.get('desc') || '', descBn: fd.get('descBn') || '',
        status: existing ? existing.status : 'active' };
      if (existing) Object.assign(existing, rec); else db.events.push(rec);
      save(db); renderAll(); ef.reset(); toast('Event saved — live on the public site now.');
    });
    var pf = adminRoot.querySelector('[data-emp-form]');
    if (pf) pf.addEventListener('submit', function (ev) {
      ev.preventDefault(); var fd = new FormData(pf);
      var id = (fd.get('id') || '').trim().toUpperCase();
      var existing = db.employees.find(function (x) { return x.id.toUpperCase() === id; });
      var rec = { id: id, name: fd.get('name'), role: fd.get('role'), blood: fd.get('blood') || '', phone: fd.get('phone'),
        validity: fd.get('validity') || '', hidden: !!fd.get('hidden') };
      if (existing) Object.assign(existing, rec); else db.employees.push(rec);
      save(db); renderAll(); pf.reset(); toast('Employee saved — verification updated instantly.');
    });
  }

  function renderEventPage() {
    var hero = document.querySelector('[data-event-page]'); if (!hero) return;
    var ev = db.events.find(function (x) { return x.id === hero.dataset.eventPage; }); if (!ev) return;
    var left = document.querySelector('[data-seats-left]');
    if (left) left.textContent = Math.max(0, (ev.seats || 0) - bookedSeats(ev.id));
    var price = document.querySelector('[data-event-price]');
    if (price) price.textContent = taka(ev.price);
    var st = eventState(ev), badge = document.querySelector('[data-event-badge]'), closed = document.querySelector('[data-event-closed]');
    if (badge && st !== 'upcoming') { badge.className = 'badge ' + (st === 'completed' ? 'done' : 'cancel'); badge.textContent = st === 'completed' ? L('Completed', 'সম্পন্ন') : L('Cancelled', 'বাতিল'); }
    if (closed && st !== 'upcoming') {
      closed.hidden = false;
      closed.textContent = st === 'completed' ? L('This tour has finished. See upcoming events for the next trip.', 'এই ট্যুর শেষ হয়েছে। পরের ট্রিপের জন্য আসন্ন ইভেন্ট দেখুন।')
        : L('This event was cancelled. Please contact us for a refund / new date: +880 1960-174034', 'এই ইভেন্ট বাতিল হয়েছে। রিফান্ড / নতুন তারিখের জন্য যোগাযোগ করুন: +880 1960-174034');
      var btn = document.querySelector('form[data-booking] button[type="submit"]');
      if (btn) btn.disabled = true;
    }
  }
  function renderAll() { renderEvents(); renderEmployees(); fillEventSelects(); renderAdmin(); renderEventPage(); }
  window.addEventListener('storage', function (e) { if (e.key === KEY) { db = load(); renderAll(); } });
  // Accessibility: link every label to its field
  document.querySelectorAll('label:not([for])').forEach(function (lab, i) {
    var field = lab.parentElement && lab.parentElement.querySelector('input,select,textarea');
    if (field) { if (!field.id) field.id = 'f-' + i; lab.setAttribute('for', field.id); }
  });
  // Lazy loading: images below the hero + sections reveal as they scroll in
  document.querySelectorAll('img:not([fetchpriority="high"])').forEach(function (img) {
    if (!img.loading) img.loading = 'lazy';
    img.decoding = 'async';
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('section.block, .card, .dest').forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.9) { el.classList.add('reveal'); io.observe(el); }
    });
  }
  applyLang(); // renders everything; English default on a new visit
})();
