/* MASAR — view: اتجاهي (MY DIRECTION) */
(function (w) {
  const M = w.M;

  const taskLine = (t) => `
    <div class="child">
      <button class="check" data-act="toggle-task" data-id="${t.id}" aria-pressed="${t.status === 'done'}" aria-label="إكمال ${M.esc(t.title)}">${M.icon.check}</button>
      <div class="t">${M.esc(t.title)}<small>${M.dur(t.estimate)}${t.due ? ' · ' + M.relDate(t.due) : ''}${t.postponed ? ` · اتأجلت ${M.times(t.postponed)}` : ''}</small></div>
      <button class="mini-btn" data-act="open-task" data-id="${t.id}">تفاصيل</button>
    </div>`;

  const goalBlock = (g) => {
    const p = M.q.goalProgress(g);
    const ms = M.q.milestonesOf(g.id);
    const prj = M.q.projectsOf(g.id);
    const tasks = M.state.tasks.filter((t) => t.goalId === g.id && !t.parentId);
    return `
      <div class="goal-block">
        <div class="goal-row">
          <span class="dom-dot" style="background:${M.domainColor(g.domain)};margin-top:8px" title="${M.esc(M.domainAr(g.domain))}"></span>
          <div class="goal-main">
            <div class="goal-title">${M.esc(g.title)}
              ${g.weight === 3 ? '<span class="chip brass">أهمية عالية</span>' : ''}
              ${g.status !== 'active' ? `<span class="chip">${g.status === 'done' ? 'خلص' : g.status === 'paused' ? 'موقوف' : 'مؤرشف'}</span>` : ''}
            </div>
            <div class="goal-meta">
              <span>${M.domainAr(g.domain)}</span>
              ${g.targetDate ? `<span>الهدف: ${M.fmtDate(g.targetDate)} (${M.relDate(g.targetDate)})</span>` : '<span>من غير تاريخ</span>'}
              <span>${p.msDone}/${p.msTotal} مرحلة · ${p.tDone}/${p.tTotal} مهمة</span>
            </div>
            <div class="progress-line"><span style="width:${p.pct}%"></span></div>
          </div>
          <div class="row" style="gap:2px">
            <button class="mini-btn" data-act="edit-goal" data-id="${g.id}">تعديل</button>
            <button class="mini-btn" data-act="add-milestone" data-goal="${g.id}">+ مرحلة</button>
            <button class="mini-btn" data-act="add-project" data-goal="${g.id}">+ مشروع</button>
          </div>
        </div>

        ${ms.length ? `<div class="children">
          ${ms.map((m) => `<div class="child">
            <button class="check" data-act="toggle-ms" data-id="${m.id}" aria-pressed="${m.done}" aria-label="إكمال ${M.esc(m.title)}">${M.icon.check}</button>
            <div class="t">${M.esc(m.title)}<small>مرحلة${m.due ? ' · ' + M.relDate(m.due) : ''}</small></div>
          </div>`).join('')}
        </div>` : ''}

        ${prj.map((pr) => {
          const pp = M.q.projectProgress(pr);
          const ptasks = M.q.tasksOfProject(pr.id).filter((t) => !t.parentId);
          return `<div class="children">
            <div class="child">
              <span class="dom-dot" style="background:var(--pine)"></span>
              <div class="t" style="font-weight:700">${M.esc(pr.title)}<small>مشروع · ${pp.done}/${pp.total} مهمة${pr.due ? ' · ' + M.relDate(pr.due) : ''}</small></div>
              <button class="mini-btn" data-act="add-task" data-project="${pr.id}" data-goal="${g.id}">+ مهمة</button>
            </div>
            ${ptasks.map(taskLine).join('')}
          </div>`;
        }).join('')}

        ${!ms.length && !prj.length ? `<div class="children"><p class="small muted">الهدف ده لسه من غير مراحل أو مشاريع. <button class="mini-btn" data-act="add-milestone" data-goal="${g.id}">ضيفي مرحلة</button> أو <button class="mini-btn" data-act="add-project" data-goal="${g.id}">مشروع</button>.</p></div>` : ''}
      </div>`;
  };

  M.views.direction = () => {
    const s = M.state;
    const conflicts = M.goalConflicts();
    const archived = s.goals.filter((g) => g.status !== 'active');
    return `
      <header class="station-head">
        <div class="station-mark">${M.icon.direction}</div>
        <div class="station-copy">
          <div class="latin">MY DIRECTION</div>
          <h1 class="h-display">اتجاهي</h1>
          <p>التسلسل اللي بيوصل النية بالفعل: اتجاه ← هدف ← مرحلة ← مشروع ← مهمة ← خطوة.</p>
        </div>
      </header>

      ${conflicts.length ? `<div class="notice warn" style="margin-bottom:18px">${M.icon.alert}
        <span><b>${conflicts.length} تعارض بين أهداف:</b> ${M.esc(conflicts[0].why)}. <button class="mini-btn" data-act="open-conflict">شوف المقارنة</button></span></div>` : ''}

      <div class="row" style="justify-content:space-between;margin-bottom:14px">
        <span class="latin">HIERARCHY</span>
        <button class="btn ghost small" data-act="add-dir">${M.icon.plus} اتجاه جديد</button>
      </div>

      ${s.dirs.length ? `<div class="tree">
        ${s.dirs.map((d) => {
          const gs = M.q.goalsOf(d.id);
          return `<div class="dir-block">
            <div class="dir-head">
              <span class="t">${M.esc(d.title)}</span>
              <span class="chip">${gs.length} هدف</span>
              <button class="mini-btn" data-act="add-goal" data-dir="${d.id}">+ هدف</button>
              <button class="mini-btn" data-act="edit-dir" data-id="${d.id}">تعديل</button>
            </div>
            ${gs.length ? gs.map(goalBlock).join('') : `<div class="goal-block"><p class="small muted">مفيش أهداف في الاتجاه ده. <button class="mini-btn" data-act="add-goal" data-dir="${d.id}">ضيفي هدف</button></p></div>`}
          </div>`;
        }).join('')}
      </div>` : `<div class="empty">
        <div class="e-ico">${M.icon.direction}</div>
        <h3>ابدأي بالاتجاه</h3>
        <p>الاتجاه هو المساحة الكبيرة في حياتك (دراسة، شغل، صحة). تحته الأهداف، وتحتها الشغل اليومي.</p>
        <button class="btn" data-act="add-dir">ضيفي أول اتجاه</button>
      </div>`}

      ${archived.length ? `<section style="margin-top:26px">
        <div class="panel-head"><h2>أهداف مركونة</h2><span class="latin">ARCHIVED</span></div>
        <div class="stack s">
          ${archived.map((g) => `<div class="row" style="justify-content:space-between;padding:10px 12px;border:1px solid var(--line-soft);border-radius:10px;background:var(--surface)">
            <span class="small">${M.esc(g.title)} <span class="chip">${g.status === 'done' ? 'خلص' : g.status === 'paused' ? 'موقوف' : 'مؤرشف'}</span></span>
            <button class="mini-btn" data-act="edit-goal" data-id="${g.id}">رجّعه/عدّل</button>
          </div>`).join('')}
        </div>
      </section>` : ''}
    `;
  };
})(window);
