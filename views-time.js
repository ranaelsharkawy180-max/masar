/* MASAR — view: وقتي (MY TIME) */
(function (w) {
  const M = w.M;

  const dayView = (iso) => {
    const cap = M.capacity(iso);
    const rows = [];
    const items = [];
    cap.fixed.forEach((c) => items.push({ type: 'fixed', start: M.toMin(c.start), dur: M.toMin(c.end) - M.toMin(c.start), title: c.title, sub: 'التزام ثابت' }));
    cap.blocks.forEach((b) => {
      const t = M.q.task(b.taskId);
      const conflict = cap.conflicts.some((x) => (x.block && x.block.id === b.id));
      items.push({ type: 'task', start: M.toMin(b.start), dur: b.dur, title: t ? t.title : 'مهمة محذوفة', sub: `${M.dur(b.dur)}${t && t.goalId && M.q.goal(t.goalId) ? ' · ' + M.q.goal(t.goalId).title : ''}`, id: b.taskId, blockId: b.id, conflict });
    });
    const hours = [];
    for (let h = 7; h <= 22; h++) hours.push(h);
    hours.forEach((h) => {
      const inHour = items.filter((it) => Math.floor(it.start / 60) === h).sort((a, b) => a.start - b.start);
      rows.push(`<div class="hour">
        <div class="h">${M.hourLabel(h)}</div>
        <div class="slot">
          ${inHour.map((it) => `<div class="blk ${it.type === 'fixed' ? 'fixed' : 'task'} ${it.conflict ? 'conflict' : ''}">
            ${M.esc(it.title)}<small>${M.toHHMM(it.start)} · ${it.sub}${it.conflict ? ' · تعارض' : ''}</small>
          </div>`).join('')}
        </div>
      </div>`);
    });
    return `<div class="day-col">
      <div class="day-head">
        <div><b>${M.dayName(iso)}</b> <span class="small muted">${M.fmtDate(iso)}</span></div>
        <div class="small muted">${cap.known ? `${M.dur(cap.free)} فاضي` : 'وقت غير مسجّل'}</div>
      </div>
      <div class="hours">${rows.join('')}</div>
    </div>`;
  };

  const weekView = (iso) => {
    const start = M.startOfWeek(iso);
    return `<div class="stack s">
      ${Array.from({ length: 7 }, (_, i) => M.addDays(start, i)).map((d) => {
        const cap = M.capacity(d);
        const tasks = cap.blocks.map((b) => M.q.task(b.taskId)).filter(Boolean);
        const due = M.q.dueOn(d);
        return `<div class="card" style="padding:14px">
          <div class="row" style="justify-content:space-between">
            <div><b>${M.dayName(d)}</b> <span class="small muted">${M.fmtDate(d)}</span>${d === M.today() ? ' <span class="chip brass">النهاردة</span>' : ''}</div>
            <div class="small muted num">${cap.known ? `${M.dur(cap.planMin)} محجوز / ${M.dur(cap.windowMin - cap.fixedMin)} متاح` : 'غير مسجّل'}</div>
          </div>
          ${tasks.length ? `<div class="row wrap" style="gap:6px;margin-top:8px">${tasks.map((t) => `<span class="chip pine">${M.toHHMM(M.toMin((cap.blocks.find((b) => b.taskId === t.id) || {}).start || '0:0'))} · ${M.esc(t.title)}</span>`).join('')}</div>` : ''}
          ${due.length ? `<div class="tiny muted" style="margin-top:6px">مستحق: ${due.map((t) => M.esc(t.title)).join('، ')}</div>` : ''}
        </div>`;
      }).join('')}
    </div>`;
  };

  const monthView = (iso) => {
    const d = M.dateOf(iso);
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const startPad = (first.getDay() + 1) % 7;
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startPad; i++) cells.push(null);
    for (let i = 1; i <= days; i++) cells.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`);
    return `<div class="card">
      <div class="panel-head"><h2>${M.monthName(d.getMonth())} ${d.getFullYear()}</h2><span class="latin">MONTH</span></div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">
        ${['اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت', 'حد'].map((x) => `<div class="tiny muted" style="text-align:center">${x}</div>`).join('')}
        ${cells.map((c) => {
          if (!c) return '<div></div>';
          const cap = M.capacity(c);
          const dueCount = M.q.dueOn(c).length;
          const load = cap.known && cap.windowMin - cap.fixedMin > 0 ? Math.min(1, cap.planMin / (cap.windowMin - cap.fixedMin)) : 0;
          return `<button data-act="time-day" data-date="${c}" style="border:1px solid ${c === M.today() ? 'var(--brass)' : 'var(--line-soft)'};border-radius:9px;padding:7px 5px;background:${c === M.today() ? 'var(--brass-soft)' : 'var(--surface)'};min-height:52px;text-align:center">
            <div class="small num" style="font-weight:700">${Number(c.slice(8))}</div>
            <div style="height:4px;border-radius:2px;background:var(--paper-2);margin:4px 3px 0"><i style="display:block;height:100%;width:${Math.round(load * 100)}%;background:var(--pine);border-radius:2px"></i></div>
            ${dueCount ? `<div class="tiny" style="color:var(--clay);margin-top:2px">${dueCount}</div>` : ''}
          </button>`;
        }).join('')}
      </div>
    </div>`;
  };

  M.views.time = () => {
    const s = M.state;
    const view = s.ui.timeView || 'day';
    const iso = s.ui.timeDate || M.today();
    const cap = M.capacity(iso);
    const rc = M.realityCheck(iso);
    const available = cap.windowMin - cap.fixedMin;
    return `
      <header class="station-head">
        <div class="station-mark">${M.icon.time}</div>
        <div class="station-copy">
          <div class="latin">MY TIME</div>
          <h1 class="h-display">وقتي</h1>
          <p>وقتك المتاح، والتزاماتك الثابتة، واللي حاجزه — عشان تشوفي الحقيقة قبل ما تخططي.</p>
        </div>
      </header>

      <div class="toolbar">
        <div class="segmented" role="group" aria-label="عرض الوقت">
          ${[['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر']].map(([k, l]) => `<button data-act="time-view" data-v="${k}" aria-pressed="${view === k}">${l}</button>`).join('')}
        </div>
        <div class="row" style="gap:4px">
          <button class="icon-btn" data-act="time-shift" data-v="-1" aria-label="السابق">${M.icon.chevron}</button>
          <button class="btn ghost small" data-act="time-today">النهاردة</button>
          <button class="icon-btn" data-act="time-shift" data-v="1" aria-label="التالي"><span style="transform:rotate(180deg);display:block">${M.icon.chevron}</span></button>
        </div>
        <div class="grow"></div>
        <button class="btn ghost small" data-act="open-windows">${M.icon.edit} نوافذ الوقت</button>
        <button class="btn small" data-act="add-block">${M.icon.plus} حجز وقت</button>
      </div>

      <div class="time-grid">
        <div>
          ${view === 'day' ? dayView(iso) : view === 'week' ? weekView(iso) : monthView(iso)}
        </div>
        <div class="stack">
          <section class="panel">
            <div class="panel-head"><h2>السعة</h2><span class="latin">CAPACITY</span></div>
            ${cap.known ? `
              <div class="cap-bar">
                <i style="width:${Math.round((cap.fixedMin / cap.windowMin) * 100)}%;background:#B9B3A4"></i>
                <i style="width:${Math.round((cap.planMin / cap.windowMin) * 100)}%;background:var(--pine)"></i>
              </div>
              <div class="legend">
                <span><i style="background:#B9B3A4"></i>التزامات داخل وقت التركيز: ${M.dur(cap.fixedMin)}</span>
                <span><i style="background:var(--pine)"></i>محجوز ${M.dur(cap.planMin)}</span>
                <span><i style="background:var(--paper-2)"></i>فاضي ${M.dur(cap.free)}</span>
              </div>
              <div class="kv" style="margin-top:14px">
                <div class="kv-row"><span class="k">نوافذ التركيز</span><span class="v num">${M.dur(cap.windowMin)}</span></div>
                <div class="kv-row"><span class="k">متاح فعليًا</span><span class="v num">${M.dur(available)}</span></div>
                <div class="kv-row"><span class="k">مستحق النهاردة</span><span class="v num">${M.dur(rc.load)}</span></div>
              </div>
              ${rc.over ? `<div class="notice warn" style="margin-top:12px">${M.icon.alert}<span>محمّل أكتر من وقتك بـ ${M.dur(rc.overload)}. <button class="mini-btn" data-act="open-reschedule" data-date="${iso}">إعادة جدولة</button></span></div>` : `<div class="notice calm" style="margin-top:12px">${M.icon.check}<span>الحمل داخل الوقت المتاح.</span></div>`}
            ` : `<p class="small muted">مفيش نوافذ وقت مسجّلة لليوم ده.</p><button class="btn ghost small" data-act="open-windows" style="margin-top:10px">سجّلي وقتك المتاح</button>`}
          </section>

          <section class="panel">
            <div class="panel-head"><h2>التعارضات</h2><span class="latin">CONFLICTS</span></div>
            ${cap.conflicts.length ? `<div class="stack s">${cap.conflicts.map((c) => `<div class="notice warn">${M.icon.alert}<span>${c.kind === 'fixed'
              ? `«${M.esc((M.q.task(c.block.taskId) || {}).title || 'حجز')}» فوق «${M.esc(c.fixed.title)}»`
              : `حجزين فوق بعض في نفس الوقت`}</span></div>`).join('')}</div>`
              : `<p class="small muted">مفيش تعارض في اليوم ده.</p>`}
            <button class="btn ghost small block" data-act="open-reschedule" data-date="${iso}" style="margin-top:12px">إعادة جدولة ذكية</button>
          </section>

          <section class="panel">
            <div class="panel-head"><h2>التزامات ثابتة</h2><span class="latin">FIXED</span></div>
            ${s.profile.commitments.length ? `<div class="kv">${s.profile.commitments.map((c) => `<div class="kv-row"><span class="k">${M.esc(c.title)}</span><span class="v num">${c.start}–${c.end}</span></div>`).join('')}</div>` : `<p class="small muted">مفيش التزامات مسجّلة.</p>`}
            <button class="btn ghost small block" data-act="open-commitments" style="margin-top:12px">تعديل الالتزامات</button>
          </section>
        </div>
      </div>
    `;
  };
})(window);
