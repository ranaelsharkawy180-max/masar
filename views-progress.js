/* MASAR — view: تقدمي (MY PROGRESS) */
(function (w) {
  const M = w.M;

  const weekDays = () => {
    const start = M.startOfWeek(M.today());
    return Array.from({ length: 7 }, (_, i) => M.addDays(start, i));
  };

  M.views.progress = () => {
    const s = M.state;
    const goals = M.q.activeGoals();
    const doneAll = s.tasks.filter((t) => t.status === 'done');
    const done7 = doneAll.filter((t) => t.doneAt && M.diffDays(M.today(), t.doneAt.slice(0, 10)) <= 7).length;
    const sessions = s.sessions.slice().sort((a, b) => (b.started || '').localeCompare(a.started || ''));
    const drift = M.estimateDrift();
    const load = M.lifeLoad();
    const week = weekDays();
    const reviews = s.reviews.slice().sort((a, b) => b.at.localeCompare(a.at));

    return `
      <header class="station-head">
        <div class="station-mark">${M.icon.progress}</div>
        <div class="station-copy">
          <div class="latin">MY PROGRESS</div>
          <h1 class="h-display">تقدمي</h1>
          <p>مش أرقام للزينة: تقدّم الأهداف، والفرق بين تقديرك والحقيقي، ومراجعة أسبوعية مبنية على بياناتك.</p>
        </div>
      </header>

      <div class="stat-grid" style="margin-bottom:22px">
        <div class="stat"><div class="v num">${done7}</div><div class="k">مهام خلصت آخر ٧ أيام</div></div>
        <div class="stat"><div class="v num">${M.q.openTasks().length}</div><div class="k">مهام مفتوحة</div></div>
        <div class="stat"><div class="v num">${goals.length}</div><div class="k">أهداف نشطة</div></div>
        <div class="stat"><div class="v num">${drift.enough ? `${drift.pct > 0 ? '+' : ''}${drift.pct}%` : '—'}</div><div class="k">${drift.enough ? `فرق التقدير في ${drift.n} جلسة` : 'محتاجة جلستين على الأقل'}</div></div>
      </div>

      <div class="intel-grid">
        <section class="intel-card">
          <h2>تقدّم الأهداف</h2>
          <div class="sub">محسوب من المراحل والمهام المكتملة فعليًا.</div>
          ${goals.length ? `<div class="bars">
            ${goals.map((g) => {
              const p = M.q.goalProgress(g);
              return `<div class="bar-row">
                <span class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${M.esc(g.title)}">${M.esc(g.title)}</span>
                <span class="track"><i style="width:${p.pct}%;background:${M.domainColor(g.domain)}"></i></span>
                <span class="val num">${p.pct}%</span>
              </div>`;
            }).join('')}
          </div>` : `<p class="small muted">مفيش أهداف نشطة.</p>`}
        </section>

        <section class="intel-card">
          <h2>خريطة الحمل الحياتي</h2>
          <div class="sub">توزيع الوقت المتبقي على مجالات حياتك — من تقديرات مهامك.</div>
          ${load.length ? `<div class="bars">
            ${load.map((r) => `<div class="bar-row">
              <span class="small">${M.esc(M.domainAr(r.dom))}</span>
              <span class="track"><i style="width:${r.pct}%;background:${M.domainColor(r.dom)}"></i></span>
              <span class="val num">${M.dur(r.min)}</span>
            </div>`).join('')}
          </div>` : `<p class="small muted">مفيش مهام مفتوحة أحسب عليها التوزيع.</p>`}
        </section>

        <section class="intel-card">
          <h2>العادات</h2>
          <div class="sub">علامة كل يوم اللي بتعمليه فعلًا. مش تقييم، مجرد متابعة.</div>
          ${s.habits.length ? `<div class="stack">
            <div class="habit-grid">
              <span></span>
              ${week.map((d) => `<span class="d">${M.dayName(d, true)}</span>`).join('')}
            </div>
            ${s.habits.map((h) => `<div class="habit-grid">
              <span class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${M.esc(h.title)}</span>
              ${week.map((d) => `<button class="habit-cell" data-act="toggle-habit" data-id="${h.id}" data-date="${d}" aria-pressed="${!!(h.marks || {})[d]}" aria-label="${M.esc(h.title)} ${M.dayName(d)}">${M.icon.check}</button>`).join('')}
            </div>`).join('')}
            <button class="btn ghost small" data-act="add-habit" style="align-self:flex-start">${M.icon.plus} عادة جديدة</button>
          </div>` : `<p class="small muted">مفيش عادات متتبعة.</p><button class="btn ghost small" data-act="add-habit" style="margin-top:8px">${M.icon.plus} عادة جديدة</button>`}
        </section>

        <section class="intel-card">
          <h2>المراجعة الأسبوعية</h2>
          <div class="sub">مراجعة مبنية على أرقامك، مش كلام عام. تقدري تحفظيها في السجل.</div>
          ${reviews.length ? `<div class="stack s" style="margin-bottom:12px">${reviews.slice(0, 2).map((r) => `<div class="notice"><span><b>${M.fmtDate(r.week)}</b><br>${M.esc(r.text)}</span></div>`).join('')}</div>` : ''}
          <button class="btn ghost small" data-act="make-review">اعملي مراجعة الأسبوع</button>
        </section>
      </div>

      <section style="margin-top:22px">
        <div class="panel-head"><h2>سجل جلسات التركيز</h2><span class="latin">SESSIONS</span></div>
        ${sessions.length ? `<div class="stack s">${sessions.slice(0, 8).map((x) => {
          const t = M.q.task(x.taskId);
          return `<div class="row" style="justify-content:space-between;padding:10px 12px;border:1px solid var(--line-soft);border-radius:10px;background:var(--surface)">
            <span class="small">${M.esc(t ? t.title : 'مهمة محذوفة')}</span>
            <span class="tiny muted num">${M.dur(x.actual)} فعلي من ${M.dur(x.planned)} مخطط · ${x.started ? M.fmtDate(x.started.slice(0, 10)) : ''}</span>
          </div>`;
        }).join('')}</div>` : `<p class="small muted">مفيش جلسات تركيز مسجّلة لسه. أول جلسة من مساحتي أو من أي مهمة.</p>`}
      </section>
    `;
  };

  M.makeReview = () => {
    const s = M.state;
    const start = M.startOfWeek(M.today());
    const week = Array.from({ length: 7 }, (_, i) => M.addDays(start, i));
    const done = s.tasks.filter((t) => t.status === 'done' && t.doneAt && week.includes(t.doneAt.slice(0, 10)));
    const planned = s.sessions.filter((x) => x.started && week.includes(x.started.slice(0, 10)));
    const actual = planned.reduce((a, x) => a + (x.actual || 0), 0);
    const est = planned.reduce((a, x) => a + (x.planned || 0), 0);
    const cap = M.capacityRange(start, 7);
    const overdue = M.q.overdue().length;
    const parts = [
      `خلصت ${done.length} مهمة هذا الأسبوع.`,
      planned.length ? `جلسات التركيز: ${planned.length} جلسة، ${M.dur(actual)} فعلي مقابل ${M.dur(est)} مخطط.` : 'مفيش جلسات تركيز مسجّلة.',
      cap.known ? `الوقت المتاح: ${M.dur(cap.total - cap.used)} من ${M.dur(cap.total)}.` : 'الوقت المتاح مش مسجّل.',
      overdue ? `${overdue} مهمة فات موعدها ومحتاجة قرار.` : 'مفيش مهام متأخرة.',
    ];
    const text = parts.join(' ');
    M.mutate('تسجيل مراجعة أسبوعية', (st) => { st.reviews.push({ id: M.uid('r'), week: start, text, at: new Date().toISOString() }); });
    M.toast('اتسجلت مراجعة الأسبوع');
  };
})(window);
