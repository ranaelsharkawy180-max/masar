/* MASAR — view: مساحتي (MY SPACE) */
(function (w) {
  const M = w.M;
  M.views = M.views || {};

  const insightCard = (i) => `
    <div class="insight ${i.sev === 'high' ? 'sev-high' : ''}">
      <div class="insight-mark">${M.icon.spark}</div>
      <div class="insight-body">
        <div class="insight-text">${M.esc(i.text)}</div>
        <div class="insight-why">${M.esc(i.why)}</div>
        <div class="insight-acts">
          ${(i.acts || []).map((a) => {
            const map = {
              reality: ['شوف الحمل', 'open-reality'],
              reschedule: ['اقترح إعادة جدولة', 'open-reschedule'],
              restart: ['ابدأ بروتوكول الاستكمال', 'open-restart'],
              settings: ['سجّل وقتك المتاح', 'open-windows'],
              conflict: ['شوف التعارض', 'open-conflict'],
              profile: ['ملف التنظيم', 'go-intel-profile'],
              dismiss: ['تجاهل', 'dismiss-insight'],
              'explore-postpone': ['نشوف مع بعض', 'explore-postpone'],
              'open-goal': ['افتح الهدف', 'open-goal'],
              'open-task': ['افتح المهمة', 'open-task'],
            };
            const [label, act] = map[a] || [a, a];
            return `<button class="btn ghost" data-act="${act}" data-key="${M.esc(i.key)}" ${i.taskId ? `data-id="${i.taskId}"` : ''} ${i.goalId ? `data-goal="${i.goalId}"` : ''}>${M.esc(label)}</button>`;
          }).join('')}
        </div>
      </div>
    </div>`;

  M.views.space = () => {
    const s = M.state;
    const nb = M.nextBest();
    const t = M.today();
    const cap = M.capacity(t);
    const rc = M.realityCheck(t);
    const goals = M.q.activeGoals();
    const insights = M.computeInsights();
    const upcoming = s.tasks.filter((x) => x.status !== 'done' && x.due && M.diffDays(x.due, t) <= 7).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
    const ranked = M.rankedTasks().slice(0, 3);
    const nothing = !s.tasks.length && !goals.length;

    const nbaHtml = nb ? `
      <section class="nba" aria-labelledby="nba-title">
        <div class="nba-route" aria-hidden="true">${M.icon.route}</div>
        <div class="nba-eyebrow"><span class="pulse"></span> الخطوة الجاية</div>
        <h2 class="nba-title" id="nba-title">${M.esc(nb.task.title)}</h2>
        <p class="nba-sub">${M.dur(nb.task.estimate)} · ${nb.task.goalId && M.q.goal(nb.task.goalId) ? M.esc(M.q.goal(nb.task.goalId).title) : 'مش مربوطة بهدف'} ${nb.task.due ? `· موعدها ${M.fmtDate(nb.task.due)}` : ''}</p>
        <div class="nba-why">
          ${nb.score.top.map((f) => `<div class="why-row"><span class="why-ico">${M.icon.flag}</span><span><b>${M.esc(f.label)}:</b> ${M.esc(f.why)}</span></div>`).join('')}
          <div class="why-row"><span class="why-ico">${M.icon.clock}</span><span><b>الوقت:</b> ${cap.known ? `${M.dur(cap.free)} فاضيين النهاردة من ${M.dur(cap.windowMin - cap.fixedMin)} متاحين` : 'مفيش نوافذ وقت مسجّلة النهاردة'}</span></div>
        </div>
        <div class="nba-actions">
          <button class="btn brass" data-act="start-focus" data-id="${nb.task.id}">${M.icon.play} ابدأ جلسة ${M.dur(nb.task.estimate)}</button>
          <button class="btn ghost" data-act="book-task" data-id="${nb.task.id}">احجزها في وقتي</button>
          <button class="btn quiet" data-act="open-task" data-id="${nb.task.id}">التفاصيل</button>
        </div>
        <p class="nba-alt">${nb.alternatives.length ? `بدائل: ${nb.alternatives.map((a) => `<b>${M.esc(a.title)}</b>`).join(' · ')}` : 'مفيش مهام تانية مفتوحة.'}</p>
      </section>` : `
      <section class="nba">
        <div class="nba-eyebrow"><span class="pulse"></span> الخطوة الجاية</div>
        <h2 class="nba-title" id="nba-title">مفيش مهام مفتوحة، فمفيش توصية.</h2>
        <p class="nba-sub">مسار مش بيخترع خطوة من غير بيانات. أضيفي هدف أو مهمة وأنا أرتّبلك الأولويات على طول.</p>
        <div class="nba-actions"><button class="btn brass" data-act="add-goal">${M.icon.plus} ضيفي هدف</button><button class="btn ghost" data-act="add-task">ضيفي مهمة</button></div>
      </section>`;

    return `
      <header class="station-head">
        <div class="station-mark">${M.icon.space}</div>
        <div class="station-copy">
          <div class="latin">MY SPACE</div>
          <h1 class="h-display">مساحتي</h1>
          <p>${s.profile.name ? `${M.esc(s.profile.name)}، ` : ''}الحالة دلوقتي، وأهم خطوة، واللي جاي — في شاشة واحدة.</p>
        </div>
      </header>

      <div class="space-top">
        ${nbaHtml}
        <div class="stack">
          <section class="panel">
            <div class="panel-head"><h2>الواقع الحالي</h2><span class="latin">REALITY</span></div>
            <div class="kv">
              <div class="kv-row"><span class="k">أهداف نشطة</span><span class="v num">${goals.length}</span></div>
              <div class="kv-row"><span class="k">مهام مفتوحة</span><span class="v num">${M.q.openTasks().length}</span></div>
              <div class="kv-row"><span class="k">وقت متاح النهاردة</span><span class="v num">${cap.known ? M.dur(cap.free) : 'غير مسجّل'}</span></div>
              <div class="kv-row"><span class="k">محجوز النهاردة</span><span class="v num">${cap.known ? M.dur(cap.planMin) : '—'}</span></div>
              <div class="kv-row"><span class="k">متأخر</span><span class="v num">${M.q.overdue().length}</span></div>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head"><h2>اتجاهك</h2><button class="mini-btn" data-act="go" data-route="/direction">الكل</button></div>
            ${goals.length ? goals.slice(0, 3).map((g) => {
              const p = M.q.goalProgress(g);
              return `<div style="margin-bottom:12px">
                <div class="row" style="justify-content:space-between"><span class="small" style="font-weight:700">${M.esc(g.title)}</span><span class="tiny muted num">${p.pct}%</span></div>
                <div class="progress-line"><span style="width:${p.pct}%"></span></div>
                ${g.targetDate ? `<div class="tiny muted" style="margin-top:4px">${M.relDate(g.targetDate)}</div>` : ''}
              </div>`;
            }).join('') : `<p class="small muted">مفيش أهداف بعد. <button class="mini-btn" data-act="add-goal">ضيفي هدف</button></p>`}
          </section>
        </div>
      </div>

      <div class="space-top" style="margin-top:22px">
        <section class="panel">
          <div class="panel-head"><h2>تركيز النهاردة</h2><span class="latin">TODAY</span></div>
          ${ranked.length ? `<div class="focus-list">${ranked.map((r, i) => `
            <div class="focus-item">
              <span class="idx num">${i + 1}</span>
              <div class="t">${M.esc(r.task.title)}<small>${M.dur(r.task.estimate)}${r.task.due ? ' · ' + M.relDate(r.task.due) : ''}</small></div>
              <button class="check" data-act="toggle-task" data-id="${r.task.id}" aria-pressed="false" aria-label="إكمال ${M.esc(r.task.title)}">${M.icon.check}</button>
            </div>`).join('')}</div>` : `<div class="empty"><h3>مفيش مهام</h3><p>أول ما تضيفي مهمة، هتظهر هنا مرتبة حسب الأهمية والموعد.</p><button class="btn ghost small" data-act="add-task">ضيفي مهمة</button></div>`}
        </section>

        <section class="panel">
          <div class="panel-head"><h2>اللي جاي</h2><span class="latin">UPCOMING</span></div>
          ${upcoming.length || rc.conflicts.length ? `
            <div class="kv">
              ${upcoming.map((x) => `<div class="kv-row"><span class="k">${M.esc(x.title)}</span><span class="v ${M.diffDays(x.due, t) < 0 ? '' : ''}" style="${M.diffDays(x.due, t) < 0 ? 'color:var(--clay)' : ''}">${M.relDate(x.due)}</span></div>`).join('')}
            </div>
            ${rc.conflicts.length ? `<div class="notice warn" style="margin-top:12px">${M.icon.alert}<span>${rc.conflicts.length} تعارض في الجدول النهاردة. <button class="mini-btn" data-act="open-reschedule">شوف الحل</button></span></div>` : ''}
          ` : `<p class="small muted">مفيش مواعيد قريبة ولا تعارضات.</p>`}
        </section>
      </div>

      <section style="margin-top:26px">
        <div class="panel-head"><h2>ملاحظات مسار</h2><span class="latin">AMBIENT INSIGHTS</span></div>
        <div class="stack">
          ${insights.length ? insights.map(insightCard).join('') : `<div class="insight"><div class="insight-mark">${M.icon.check}</div><div class="insight-body"><div class="insight-text">مفيش حاجة محتاجة انتباهك دلوقتي.</div><div class="insight-why">هظهر هنا لما يكون في حمل زيادة، أو مهمة بتتأجل، أو هدف واقف.</div></div></div>`}
        </div>
      </section>

      ${nothing ? `<div class="notice calm" style="margin-top:22px">${M.icon.spark}<span>عايزة تشوفي مسار شغال ببيانات كاملة؟ <button class="mini-btn" data-act="seed">املأي بيانات تجريبية</button> — وتقدري تحذفيها في أي وقت من الإعدادات.</span></div>` : ''}
    `;
  };
})(window);
