/* MASAR — util: ids, dates, dom, icons, toasts, sheets, confirm */
(function (w) {
  const M = (w.M = w.M || {});

  /* ---------- ids ---------- */
  let seq = 0;
  M.uid = (p) => `${p || 'x'}_${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

  /* ---------- text ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  M.esc = esc;
  M.attr = esc;
  M.clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  /* ---------- dates ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  M.iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  M.today = () => M.iso(new Date());
  M.dateOf = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); };
  M.addDays = (iso, n) => { const d = M.dateOf(iso); d.setDate(d.getDate() + n); return M.iso(d); };
  M.diffDays = (a, b) => Math.round((M.dateOf(a) - M.dateOf(b)) / 86400000);
  M.weekday = (iso) => M.dateOf(iso).getDay(); // 0 = Sunday
  M.startOfWeek = (iso) => M.addDays(iso, -((M.weekday(iso) + 1) % 7)); // Monday start
  M.isoWeek = (iso) => {
    const d = M.dateOf(iso); const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7));
    const w1 = new Date(t.getFullYear(), 0, 4);
    return 1 + Math.round(((t - w1) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7);
  };
  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const AR_DAYS_S = ['حد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  M.monthName = (m) => AR_MONTHS[m];
  M.dayName = (iso, short) => (short ? AR_DAYS_S : AR_DAYS)[M.weekday(iso)];
  M.fmtDate = (iso, opts) => {
    if (!iso) return '';
    const d = M.dateOf(iso); const o = opts || {};
    const day = o.weekday ? M.dayName(iso, o.short) + ' ' : '';
    const y = o.year ? ' ' + d.getFullYear() : '';
    return `${day}${d.getDate()} ${AR_MONTHS[d.getMonth()]}${y}`;
  };
  M.relDate = (iso) => {
    if (!iso) return '';
    const n = M.diffDays(iso, M.today());
    if (n === 0) return 'النهاردة';
    if (n === 1) return 'بكرة';
    if (n === -1) return 'امبارح';
    if (n < 0) return `متأخر ${M.days(n)}`;
    if (n <= 6) return `بعد ${M.days(n)}`;
    return M.fmtDate(iso);
  };

  /* ---------- arabic plurals ---------- */
  M.days = (n) => {
    const a = Math.abs(n);
    if (a === 1) return 'يوم واحد';
    if (a === 2) return 'يومين';
    if (a <= 10) return `${a} أيام`;
    return `${a} يوم`;
  };
  M.times = (n) => {
    const a = Math.abs(n);
    if (a === 1) return 'مرة واحدة';
    if (a === 2) return 'مرتين';
    if (a <= 10) return `${a} مرات`;
    return `${a} مرة`;
  };

  /* ---------- minutes ---------- */
  M.toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
  M.toHHMM = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(Math.round(min % 60))}`;
  M.dur = (min) => {
    const m = Math.max(0, Math.round(min));
    if (m < 60) return `${m} د`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h} س ${r} د` : `${h} س`;
  };
  M.hourLabel = (h) => {
    const suffix = h < 12 ? 'ص' : 'م';
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${hh} ${suffix}`;
  };

  /* ---------- dom ---------- */
  M.$ = (sel, root) => (root || document).querySelector(sel);
  M.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  M.html = (str) => { const t = document.createElement('template'); t.innerHTML = str.trim(); return t.content.firstElementChild; };
  M.announce = (msg) => { const n = M.$('#live'); if (n) n.textContent = msg; };

  /* ---------- icons ---------- */
  const svg = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${d}</svg>`;
  M.icon = {
    space: svg('<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/>'),
    direction: svg('<circle cx="12" cy="12" r="8"/><path d="m15 9-2.2 4.8L8 16l2.2-4.8Z"/>'),
    work: svg('<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 10h8M8 14h5"/>'),
    time: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>'),
    progress: svg('<path d="M4 18V9M10 18V5M16 18v-6M22 18H2"/>'),
    intel: svg('<path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><circle cx="12" cy="12" r="3.4"/>'),
    check: svg('<path d="m5 13 4 4L19 7"/>'),
    x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'),
    alert: svg('<path d="M12 8v5M12 16.5v.5"/><path d="M10.3 4.3 3.2 17a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z"/>'),
    target: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/>'),
    flag: svg('<path d="M6 21V4h11l-1.6 4L17 12H6"/>'),
    calendar: svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>'),
    play: svg('<path d="M8 5.5v13l10-6.5Z"/>'),
    pause: svg('<path d="M9 5v14M15 5v14"/>'),
    trash: svg('<path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/>'),
    edit: svg('<path d="M4 20h4l10-10-4-4L4 16Z"/><path d="m14 6 4 4"/>'),
    chevron: svg('<path d="m9 6 6 6-6 6"/>'),
    down: svg('<path d="m6 9 6 6 6-6"/>'),
    spark: svg('<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6Z"/>'),
    eye: svg('<path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>'),
    undo: svg('<path d="M9 7H15a5 5 0 0 1 0 10H8"/><path d="M12 4 9 7l3 3"/>'),
    scale: svg('<path d="M12 4v16M6 8h12"/><path d="M6 8 4 14h4Zm12 0-2 6h4Z"/>'),
    layers: svg('<path d="m12 4 8 4-8 4-8-4Z"/><path d="m4 12 8 4 8-4"/><path d="m4 16 8 4 8-4"/>'),
    route: svg('<path d="M6 19c0-6 5-6 6-10 1-3 3-4 6-4"/><circle cx="6" cy="19" r="1.6"/>'),
    clock: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>'),
  };

  /* ---------- toast ---------- */
  M.toast = (msg, action) => {
    const root = M.$('#toast-root'); if (!root) return;
    const el = M.html(`<div class="toast"><span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}</div>`);
    if (action) el.querySelector('button').addEventListener('click', () => { action.run(); el.remove(); });
    while (root.children.length >= 2) root.removeChild(root.firstElementChild);
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(() => el.remove(), 260); }, action ? 6500 : 3200);
  };

  /* ---------- sheet (modal) ---------- */
  let sheetReturn = null;
  M.sheet = (opts) => {
    const root = M.$('#overlay-root');
    sheetReturn = document.activeElement;
    root.hidden = false;
    root.innerHTML = `
      <div class="overlay-scrim" data-close="1"></div>
      <div class="sheet ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet-head">
          <div>
            <div class="sheet-title" id="sheet-title">${esc(opts.title || '')}</div>
            ${opts.sub ? `<p class="small muted" style="margin-top:4px">${esc(opts.sub)}</p>` : ''}
          </div>
          <button class="icon-btn" data-close="1" aria-label="إغلاق">${M.icon.x}</button>
        </div>
        <div class="sheet-body" id="sheet-body">${opts.body || ''}</div>
        <div class="sheet-foot" id="sheet-foot">${opts.foot || ''}</div>
      </div>`;
    root.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', () => M.closeSheet()));
    if (typeof opts.onMount === 'function') opts.onMount(root.querySelector('.sheet'));
    const f = root.querySelector('input,textarea,select,button.btn'); if (f) setTimeout(() => f.focus(), 60);
    return root.querySelector('.sheet');
  };
  M.closeSheet = () => {
    const root = M.$('#overlay-root'); if (!root) return;
    root.hidden = true; root.innerHTML = '';
    if (sheetReturn && sheetReturn.focus) sheetReturn.focus();
  };
  M.sheetOpen = () => { const r = M.$('#overlay-root'); return r && !r.hidden; };

  /* ---------- confirm ---------- */
  M.confirm = (o) => new Promise((resolve) => {
    const foot = `<button class="btn ${o.danger ? 'danger' : ''}" id="cf-yes">${esc(o.yes || 'أكّد')}</button>
      <button class="btn quiet" id="cf-no">${esc(o.no || 'إلغاء')}</button>`;
    M.sheet({ title: o.title, body: `<p class="lead">${o.body || ''}</p>${o.detail ? `<div class="notice">${o.detail}</div>` : ''}`, foot });
    const done = (v) => { M.closeSheet(); resolve(v); };
    M.$('#cf-yes').onclick = () => done(true);
    M.$('#cf-no').onclick = () => done(false);
  });
})(window);
