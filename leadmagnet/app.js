/* ═══════════════════════════════════════════════════════════════
   Лийд магнит „Притеснение“ — opt-in + thank-you (един файл).
   КОНФИГУРАЦИЯТА Е НАЙ-ОТГОРЕ. Стойности с „[ПОСТАВИ“ се третират като непоставени.
   ═══════════════════════════════════════════════════════════════ */
var CONFIG = {
  // ?type=free → колона „Лийд от безплатен ресурс“ (FREE_RESOURCE) в SETTER pipeline-а.
  // Токенът е същият като при другите страници (публичен в клиентския код на magnet/app.js).
  CRM_WEBHOOK_URL: 'https://crm-denis-dimov.vercel.app/api/webhooks/lead?token=cb-secret-denisdimov-hv4e37cislfo05r6tq9j&type=free',
  LEAD_SOURCE: 'Лийд магнит · Правилото на 3-те секунди',   // текстът в „Източник“ в CRM
  THANK_YOU_URL: '/leadmagnet/thank-you.html',
  PDF_URL: '/leadmagnet/assets/pravilo-3-sekundi.pdf',
  VIDEO_URL: '[ПОСТАВИ: YouTube unlisted или Vimeo линк]',
  VIDEO_POSTER: '',                           // по желание: 'assets/video-poster.webp'
  VIDEO_CHAPTERS: [                           // [ПОСТАВИ: след като видеото е готово] напр. { t: 0, label: 'Защо замръзваш' }
    // { t: 0, label: '...' },
  ],
  VIDEO_DEADLINE_MINUTES: null,               // напр. 60 → реален срок (таймер + заключване). null = изключено
  CALENDAR_URL: '[ПОСТАВИ: общ календар]',
  PAID_BOOK_URL: '[ПОСТАВИ]',
  SHOW_PAID_BOOK: false,                      // включва се в петък
  ENABLE_QUALIFIER: false,                     // въпрос за самоидентификация преди формата
  META_PIXEL_ID: '1008293798156260',
  PRIVACY_URL: 'https://metodut-tq-goni.convertbuilder.com/politika-za-poveritelnost',       // [ПОСТАВИ: потвърди финалния URL]
  LEAD_EVENT_TIMEOUT_MS: 3000
};

/* Текстове на вариантите на заглавието. ?v=a|b|c (невалидно → a). Редактирай тук. */
var VARIANTS = {
  a: {
    h1: 'Как Да Превърнеш Притеснението Пред Привлекателните Жени В Действие, Преди Мозъкът Ти Да Те Спре, С <span class="hl">Правилото На <span class="nw">3-те Секунди</span></span>...',
    sub: 'Мозъкът ти има 3 секунди, преди да си намери извинение да не отидеш. В това безплатно ръководство Денис Димов ти показва как да ги използваш, <strong>без заучени реплики и без пикъп.</strong>'
  },
  b: {
    h1: 'Как да заговориш жената, която харесваш, <span class="dim">дори когато те е страх</span>',
    sub: 'Безплатно PDF ръководство + ~30-минутно видео от Денис Димов. <strong>Малки, ясни стъпки. Без заучени реплики и без пикъп.</strong>'
  },
  c: {
    h1: 'За нормални мъже, които се притесняват около жени. <span class="dim">Не е пикъп.</span>',
    sub: 'Безплатно PDF ръководство + видео от Денис Димов за мъже, които не смеят да кажат „здрасти“. <strong>Без реплики за заучаване. Без трикове.</strong>'
  }
};

/* ─── Помощни ─── */
function isSet(v) { return typeof v === 'string' && v && v.indexOf('[ПОСТАВИ') === -1; }
function $(s, r) { return (r || document).querySelector(s); }
function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} }
function uuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
  });
}
var TEST_MODE = /[?&]test(=|&|$)/.test(location.search); // ?test → не праща към CRM

/* ─── UTM + вариант (пазят се в sessionStorage) ─── */
var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
(function persistParams() {
  var q = new URLSearchParams(location.search);
  UTM_KEYS.forEach(function (k) { if (q.get(k)) store(k, q.get(k)); });
  var v = (q.get('v') || '').toLowerCase();
  if (VARIANTS[v]) store('lm_variant', v);
})();
function getVariant() { var v = store('lm_variant'); return VARIANTS[v] ? v : 'a'; }

/* ─── Малки Meta Pixel помощници ─── */
function fbTrack(name, params, opts) {
  try { if (typeof fbq === 'function') fbq('track', name, params || {}, opts || {}); } catch (e) {}
}
function fbCustom(name, params) {
  try { if (typeof fbq === 'function') fbq('trackCustom', name, params || {}); } catch (e) {}
}

/* ─── Телефон: валидация и нормализация до +359… ─── */
function normalizePhone(raw) {
  var s = String(raw || '').replace(/[\s\-().\/]/g, '');
  if (!/^\+?\d+$/.test(s)) return null;
  var n;
  if (s.indexOf('+359') === 0) n = s.slice(4);
  else if (s.indexOf('00359') === 0) n = s.slice(5);
  else if (s.indexOf('359') === 0 && s.length >= 11) n = s.slice(3);
  else if (s.charAt(0) === '0' && s.charAt(1) !== '0') n = s.slice(1);
  else return null;
  if (!/^[1-9]\d{7,8}$/.test(n)) return null;
  return '+359' + n;
}

/* ─── Отзиви: съобщения един по един със стрелки (repo agatev200-hash/denis-social-proof) ─── */
var GH_BASE = 'https://raw.githubusercontent.com/agatev200-hash/denis-social-proof/main/';
var TESTIMONIAL_COUNT = 36;
var TEXT_TESTIMONIALS = [
  { name: 'Стефан', rating: 5, text: 'Трябва да се действа, веднъж ще те отхвърлят, втори път ще те отхвърлят, трети път ще стане, няма място за страх и притеснение' }
];
function initTestimonials() {
  var root = $('#tt'); if (!root) return;
  var view = $('.tt-viewport', root), slides = [], idx = 0;
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function show(i) {
    if (!slides.length) return;
    idx = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.el.classList.toggle('is-on', k === idx); });
    [idx - 1, idx, idx + 1].forEach(function (k) {
      var s = slides[(k + slides.length) % slides.length];
      if (s.img && s.img.getAttribute('data-src')) { s.img.src = s.img.getAttribute('data-src'); s.img.removeAttribute('data-src'); }
    });
  }
  function addText(t) {
    var el = document.createElement('div'); el.className = 'tt-slide';
    el.innerHTML = '<div class="quote"><div class="who"><span class="avatar">' + esc(t.name[0]) + '</span>' + esc(t.name) + '</div><div class="stars" aria-label="5 от 5">★★★★★</div><p>„' + esc(t.text) + '“</p></div>';
    view.appendChild(el); slides.push({ el: el });
  }
  function addImage(src) {
    var el = document.createElement('div'); el.className = 'tt-slide';
    var img = document.createElement('img'); img.alt = 'Съобщение от мъж, работил с Денис'; img.decoding = 'async'; img.setAttribute('data-src', src);
    el.appendChild(img);
    var slide = { el: el, img: img };
    img.onerror = function () { var k = slides.indexOf(slide); if (k === -1) return; slides.splice(k, 1); el.remove(); show(idx >= slides.length ? 0 : idx); };
    view.appendChild(el); slides.push(slide);
  }
  addImage(GH_BASE + 'messages/msg-37.jpg');
  TEXT_TESTIMONIALS.forEach(addText);
  for (var i = 1; i <= TESTIMONIAL_COUNT; i++) addImage(GH_BASE + 'messages/msg-' + pad(i) + '.jpg');
  show(0);
  $('.tt-prev', root).addEventListener('click', function () { show(idx - 1); });
  $('.tt-next', root).addEventListener('click', function () { show(idx + 1); });
  var x0 = null;
  root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', function (e) {
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

/* ═══════════════════════════ OPT-IN СТРАНИЦА ═══════════════════════════ */
function initOptin() {
  var variant = getVariant();

  // Вариант на заглавието
  var vv = VARIANTS[variant];
  $('#h1').innerHTML = vv.h1;
  $('#sub').innerHTML = vv.sub;

  // Връзки към политиката от конфигурацията
  $all('[data-privacy]').forEach(function (a) { a.href = CONFIG.PRIVACY_URL; });

  initTestimonials();
  initVideoPlay();

  var sheet = $('#sheet'), bg = $('#sheetBg'), step1 = $('#step1'), step2 = $('#step2');
  var form = $('#leadForm'), backBtn = $('#backBtn'), sticky = $('#sticky');
  var qAnswer = '', lastFocus = null, viewContentSent = false, submitting = false;

  function showStep(n) {
    step1.hidden = n !== 1; step2.hidden = n !== 2;
    backBtn.hidden = !(n === 2 && CONFIG.ENABLE_QUALIFIER);
    var target = n === 1 ? $('.opt', step1) : $('input[name="name"]', form);
    setTimeout(function () { if (target) target.focus({ preventScroll: true }); }, 60);
  }
  function openSheet() {
    lastFocus = document.activeElement;
    bg.classList.add('on'); sheet.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
    sticky.classList.remove('on');
    showStep(CONFIG.ENABLE_QUALIFIER && !qAnswer ? 1 : 2);
    if (!viewContentSent) { viewContentSent = true; fbTrack('ViewContent', { content_name: 'Лийд магнит — Притеснение' }); }
  }
  function closeSheet() {
    bg.classList.remove('on'); sheet.classList.remove('on');
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    updateSticky();
  }
  $all('[data-open]').forEach(function (b) { b.addEventListener('click', openSheet); });
  $('#sheetClose').addEventListener('click', closeSheet);
  bg.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) {
    if (!sheet.classList.contains('on')) return;
    if (e.key === 'Escape') closeSheet();
    if (e.key === 'Tab') { // фокус капан
      var f = $all('button:not([hidden]):not([disabled]),input,a[href]', sheet).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Стъпка 1 → 2
  $all('.opt', step1).forEach(function (o) {
    o.addEventListener('click', function () { qAnswer = o.getAttribute('data-q'); showStep(2); });
  });
  backBtn.addEventListener('click', function () { showStep(1); });

  // Sticky CTA: след hero бутона, скрит при финалното CTA и при отворена форма
  var heroCta = $('#heroCta'), finalSec = $('#final');
  var heroGone = false, finalSeen = false;
  function updateSticky() {
    sticky.classList.toggle('on', heroGone && !finalSeen && !sheet.classList.contains('on'));
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      var r = en[0].boundingClientRect; heroGone = !en[0].isIntersecting && r.top < 0; updateSticky();
    }).observe(heroCta);
    if (finalSec) new IntersectionObserver(function (en) { finalSeen = en[0].isIntersecting; updateSticky(); }, { threshold: .25 }).observe(finalSec);
  }

  // ─ Валидация + submit ─
  function f(name) { return form.querySelector('[name="' + name + '"]'); }
  function err(name, on) {
    var e = form.querySelector('[data-err="' + name + '"]'); if (e) e.hidden = !on;
    var i = f(name); if (i && i.type !== 'checkbox') i.classList.toggle('bad', on);
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (submitting) return;
    var name = f('name').value.trim(), email = f('email').value.trim(), phoneRaw = f('phone').value.trim();
    var phone = normalizePhone(phoneRaw), consent = f('consent').checked, ok = true;
    var checks = {
      name: !!name,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email),
      phone: !!phone,
      consent: consent
    };
    Object.keys(checks).forEach(function (k) { err(k, !checks[k]); if (!checks[k]) ok = false; });
    if (!ok) { var firstBad = form.querySelector('.bad') || f('consent'); firstBad.focus(); return; }

    submitting = true;
    var btn = $('#submitBtn');
    btn.disabled = true; btn.innerHTML = '<span class="spin" aria-hidden="true"></span> Изпращане...';

    var eventId = uuid();
    var utm = {}; UTM_KEYS.forEach(function (k) { utm[k] = store(k) || ''; });
    var note = 'Ситуация: ' + (qAnswer || (CONFIG.ENABLE_QUALIFIER ? '(не е отговорил)' : '(въпросът е изключен)')) + ' | Вариант на заглавието: ' + variant.toUpperCase();
    var payload = {
      name: name, email: email, phone: phone, source: CONFIG.LEAD_SOURCE, note: note,
      utm_source: utm.utm_source, utm_medium: utm.utm_medium, utm_campaign: utm.utm_campaign,
      utm_content: utm.utm_content, utm_term: utm.utm_term, variant: variant, event_id: eventId
    };
    store('lm_name', name);

    var leadSent = false, navigated = false;
    function sendLead() { // Lead — само веднъж
      if (leadSent) return; leadSent = true;
      fbTrack('Lead', { content_name: 'Лийд магнит — Притеснение', content_category: variant }, { eventID: eventId });
    }
    function go() {
      if (navigated) return; navigated = true; sendLead();
      setTimeout(function () { location.href = CONFIG.THANK_YOU_URL + (TEST_MODE ? '?test' : ''); }, 250);
    }

    if (TEST_MODE) { console.info('[test] payload', payload); return go(); }

    // text/plain + no-cors: без preflight; promise се отхвърля само при реална мрежова грешка.
    function post() {
      return fetch(CONFIG.CRM_WEBHOOK_URL, { method: 'POST', mode: 'no-cors', keepalive: true,
        headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(payload) });
    }
    var timer = setTimeout(go, CONFIG.LEAD_EVENT_TIMEOUT_MS); // не губим събитието и потребителя
    post().then(function () { clearTimeout(timer); go(); }).catch(function (e) {
      console.error('CRM webhook failed, retry in 1.5s', e);
      setTimeout(function () {
        post().catch(function (e2) { console.error('CRM webhook retry failed', e2); });
      }, 1500);
      // Човекът отива на thank-you и при грешка (след като retry-ят е излетял, keepalive).
      clearTimeout(timer); setTimeout(go, 1700);
    });
  });
}

/* ─── Play бутон по средата на видео отзивите ─── */
function initVideoPlay() {
  var vids = $all('.video-item video, .vsl video');
  vids.forEach(function (v) {
    var item = v.parentNode; item.style.position = 'relative';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'vplay'; b.setAttribute('aria-label', 'Пусни видеото');
    item.appendChild(b);
    b.addEventListener('click', function () { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); });
    v.addEventListener('play', function () {
      item.classList.add('is-playing');
      vids.forEach(function (o) { if (o !== v && !o.paused) o.pause(); });
    });
    v.addEventListener('pause', function () { item.classList.remove('is-playing'); });
    v.addEventListener('ended', function () { item.classList.remove('is-playing'); });
  });
}

/* ═══════════════════════════ THANK-YOU СТРАНИЦА ═══════════════════════════ */
function parseVideo(url) {
  if (!isSet(url)) return null;
  var m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return { type: 'yt', id: m[1] };
  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-z0-9]+))?/i);
  if (m) return { type: 'vimeo', id: m[1], hash: m[2] || '' };
  return null;
}
function loadScript(src) {
  return new Promise(function (res, rej) {
    var s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
function fmt(t) { var m = Math.floor(t / 60), s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

function initThanks() {
  var pdf = $('#pdfBtn');
  if (isSet(CONFIG.PDF_URL)) { pdf.href = CONFIG.PDF_URL; pdf.setAttribute('download', ''); }
  else { pdf.href = '#'; pdf.addEventListener('click', function (e) { e.preventDefault(); alert('Ръководството още не е качено.'); }); console.warn('PDF_URL не е поставен'); }
}

if (document.body.getAttribute('data-page') === 'thanks') initThanks(); else initOptin();
