/* MASAR — view: مشاريعي (MY WORK) */
(function (w) {
  const M = w.M;
  M.workFilter = { q: '', status: 'all', domain: 'all' };

  const matches = (t) => {
    const f = M.workFilter;
    if (f.status === 'open' && t.status === 'done') return false;
    if (f.status === 'done' && t.status !== 'done') return false;
    if (f.status === 'overdue' && !(t.due && t.due < M.today() && t.status !== 'done')) return false;
    if (f.domain !== 'all') {
      const g = t.goalId ? M.q.goal(t.goalId) : null;
      const dom = (g && g.domain) || t.domain;
      if (dom !== f.domain) return false;
    }
    if (f.q) {
      const hay = `${t.title} ${(t.goalId && M.q.goal(t.goalId) ? M.q.goal(t.goalId).title : '')}`.toLowerCase();
      if (!hay.includes(f.q.toLowerCase())) return false;
    }
    return true;
  };

  const row = (t) => {
    const g = t.goalId ? M.q.goal(t.goalId) : null;
    const pr = t.projectId ? M.q.project(t.projectId) : null;
    const dom = (g && g.domain) || t.domain || 'other';
    const overdue = t.due && t.due < M.today() && t.status !== 'done';
    const dep = (t.dependsOn || []).map((id) => M.q.task(id)).filter((x) => x && x.status !== 'done');
    return `<div class="task-row ${t.status === 'done' ? 'done' : ''}">
      <button class="check" data-act="toggle-task" data-id="${t.id}" aria-pressed="${t.status === 'done'}" aria-label="إكمال ${M.esc(t.title)}">${M.icon.check}</button>
      <div class="task-main">
        <div class="task-title">${M.esc(t.title)}</div>
        <div class="task-meta">
          <span class="row" style="gap:5px"><i class="dom-dot" style="background:${M.domainColor(dom)}"></i>${M.esc(g ? g.title : M.domainAr(dom))}</span>
          ${pr ? `<span>${M.esc(pr.title)}</span>` : ''}
          <span>${M.dur(t.estimate)}</span>
          ${t.due ? `<span style="${overdue ? 'color:var(--clay);font-weight:700' : ''}">${overdue ? M.relDate(t.due) : M.relDate(t.due)}</span>` : '<span>من غير موعد</span>'}
          ${t.postponed ? `<span class="chip clay" style="font-size:10.5px;padding:1px 7px">اتأجلت ${M.times(t.postponed)}</span>` : ''}
          ${dep.length ? `<span class="chip" style="font-size:10.5px;padding:1px 7px">مستنية ${M.esc(dep[0].title.slice(0, 22))}</span>` : ''}
        </div>
      </div>
      <div class="task-side">
        <button class="icon-btn" data-act="start-focus" data-id="${t.id}" title="جلسة تركيز" aria-label="جلسة تركيز">${M.icon.play}</button>
        <button class="icon-btn" data-act="postpone-task" data-id="${t.id}" title="تأجيل" aria-label="تأجيل">${M.icon.calendar}</button>
        <button class="icon-btn" data-act="edit-task" data-id="${t.id}" title="تعديل" aria-label="تعديل">${M.icon.edit}</button>
      </div>
    </div>`;
  };

  const board = (tasks) => {
    const cols = [
      { k: 'todo', t: 'لسه ما بدأتش' },
      { k: 'doing', t: 'شغّالة' },
      { k: 'done', t: 'خلصت' },
    ];
    return `<div class="board">${cols.map((c) => {
      const items = tasks.filter((t) => (c.k === 'done' ? t.status === 'done' : t.status === c.k));
      return `<div class="board-col">
        <h3><span>${c.t}</span><span class="num">${items.length}</span></h3>
        ${items.map((t) => `<div class="board-card">
          <div class="t">${M.esc(t.title)}</div>
          <div class="m"><span>${M.dur(t.estimate)}</span>${t.due ? `<span>${M.relDate(t.due)}</span>` : ''}</div>
          <div class="row" style="margin-top:8px;gap:2px">
            ${t.status !== 'done' ? `<button class="mini-btn" data-act="toggle-task" data-id="${t.id}">خلصت</button>` : ''}
            ${t.status === 'todo' ? `<button class="mini-btn" data-act="set-doing" data-id="${t.id}">ابدأ</button>` : ''}
            <button class="mini-btn" data-act="open-task" data-id="${t.id}">تفاصيل</button>
          </div>
        </div>`).join('') || `<p class="tiny muted" style="padding:6px">فاضي</p>`}
      </div>`;
    }).join('')}</div>`;
  };

  M.views.work = () => {
    const s = M.state;
    const all = s.tasks.filter((t) => !t.parentId || t.status !== 'done');
    const filtered = all.filter(matches);
    const projects = s.projects;
    const view = s.ui.workView || 'list';
    return `
      <header class="station-head">
        <div class="station-mark">${M.icon.work}</div>
        <div class="station-copy">
          <div class="latin">MY WORK</div>
          <h1 class="h-display">مشاريعي</h1>
          <p>كل الشغل في مكان واحد: مشاريع، مهام، اعتماديات، ومواعيد — بترتيب الأولوية.</p>
        </div>
      </header>

      <div class="toolbar">
        <div class="search">
          ${M.icon.search}
          <input class="input" id="work-search" type="search" placeholder="دوّري على مهمة أو هدف" value="${M.esc(M.workFilter.q)}" aria-label="بحث">
        </div>
        <div class="segmented" role="group" aria-label="حالة المهام">
          ${[['all', 'الكل'], ['open', 'مفتوحة'], ['overdue', 'متأخرة'], ['done', 'خلصت']].map(([k, l]) => `<button data-act="work-status" data-v="${k}" aria-pressed="${M.workFilter.status === k}">${l}</button>`).join('')}
        </div>
        <div class="segmented" role="group" aria-label="طريقة العرض">
          <button data-act="work-view" data-v="list" aria-pressed="${view === 'list'}">قائمة</button>
          <button data-act="work-view" data-v="board" aria-pressed="${view === 'board'}">لوحة</button>
        </div>
        <button class="btn small" data-act="add-task">${M.icon.plus} مهمة</button>
      </div>

      <div class="row wrap" style="gap:6px;margin-bottom:16px">
        <button class="chip ${M.workFilter.domain === 'all' ? 'pine' : ''}" data-act="work-domain" data-v="all">كل المجالات</button>
        ${M.q.domains().map((d) => `<button class="chip ${M.workFilter.domain === d ? 'pine' : ''}" data-act="work-domain" data-v="${d}"><i class="dom-dot" style="background:${M.domainColor(d)}"></i>${M.esc(M.domainAr(d))}</button>`).join('')}
      </div>

      ${projects.length ? `<div class="row wrap" style="gap:8px;margin-bottom:18px">
        ${projects.map((p) => {
          const pp = M.q.projectProgress(p);
          return `<button class="ghost-btn" data-act="open-project" data-id="${p.id}" style="border-radius:10px">
            <span style="font-weight:700">${M.esc(p.title)}</span>
            <span class="tiny muted num">${pp.done}/${pp.total}</span>
          </button>`;
        }).join('')}
      </div>` : ''}

      ${filtered.length ? (view === 'board' ? board(filtered) : `<div>${filtered.map(row).join('')}</div>`) : `<div class="empty">
        <div class="e-ico">${M.icon.work}</div>
        <h3>${all.length ? 'مفيش نتايج للفلتر ده' : 'مفيش مهام لسه'}</h3>
        <p>${all.length ? 'جرّبي تغيير الفلتر أو البحث.' : 'المهمة هنا هي أصغر وحدة تنفيذ. اربطيها بهدف عشان تعرفي ليه بتعمليها.'}</p>
        <button class="btn" data-act="add-task">${M.icon.plus} ضيفي مهمة</button>
      </div>`}
    `;
  };

  /* project detail sheet body (used by app.js) */
  M.projectSheet = (id) => {
    const p = M.q.project(id);
    if (!p) return null;
    const g = p.goalId ? M.q.goal(p.goalId) : null;
    const tasks = M.q.tasksOfProject(id);
    const pp = M.q.projectProgress(p);
    return {
      title: p.title,
      sub: `${g ? g.title : 'من غير هدف'} · ${pp.done}/${pp.total} مهمة · ${p.due ? 'موعد ' + M.fmtDate(p.due) : 'من غير موعد'}`,
      body: `<div class="stack">
        <div class="progress-line brass"><span style="width:${pp.pct}%"></span></div>
        ${tasks.length ? tasks.map((t) => `<div class="task-row">
          <button class="check" data-act="toggle-task" data-id="${t.id}" aria-pressed="${t.status === 'done'}">${M.icon.check}</button>
          <div class="task-main"><div class="task-title">${M.esc(t.title)}</div>
          <div class="task-meta"><span>${M.dur(t.estimate)}</span>${t.due ? `<span>${M.relDate(t.due)}</span>` : ''}${t.dependsOn && t.dependsOn.length ? `<span>${t.dependsOn.length} اعتمادية</span>` : ''}</div></div>
        </div>`).join('') : `<p class="small muted">مفيش مهام في المشروع ده.</p>`}
      </div>`,
      foot: `<button class="btn small" data-act="add-task" data-project="${p.id}" data-goal="${p.goalId || ''}">${M.icon.plus} مهمة جديدة</button>
        <button class="btn ghost small" data-act="close-sheet">إغلاق</button>`,
    };
  };
})(window);
