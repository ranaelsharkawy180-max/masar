/* MASAR — app: router, shell, action dispatcher */
(function (w) {
  const M = w.M;
  const S = () => M.state;

  const NAV = [
    { path: '/space', ar: 'مساحتي', en: 'MY SPACE', icon: 'space' },
    { path: '/direction', ar: 'اتجاهي', en: 'MY DIRECTION', icon: 'direction' },
    { path: '/work', ar: 'مشاريعي', en: 'MY WORK', icon: 'work' },
    { path: '/time', ar: 'وقتي', en: 'MY TIME', icon: 'time' },
    { path: '/progress', ar: 'تقدمي', en: 'MY PROGRESS', icon: 'progress' },
    { path: '/intelligence', ar: 'ذكاء مسار', en: 'INTELLIGENCE', icon: 'intel' },
  ];

  const route = () => {
    const h = (location.hash || '').replace(/^#/, '');
    const path = h.split('?')[0] || '/space';
    return path === '/' ? '/space' : path;
  };

  M.routeName = () => { const f = NAV.find((n) => n.path === route()); return f ? f.ar : 'مسار'; };

  const badges = () => {
    const insights = M.state.profile.prefs.proactive ? M.computeInsights().length : 0;
    const overdue = M.q.overdue().length;
    return { '/intelligence': insights, '/work': overdue };
  };

  const renderNav = () => {
    const cur = route();
    const b = badges();
    const rail = M.$('#rail-nav');
    if (rail) rail.innerHTML = NAV.map((n) => `<a class="nav-item" href="#${n.path}" ${cur === n.path ? 'aria-current="page"' : ''}>
      <span class="node" aria-hidden="true"></span>
      <span><span class="nav-ar">${n.ar}</span><span class="nav-en">${n.en}</span></span>
      ${b[n.path] ? `<span class="badge">${b[n.path]}</span>` : ''}
    </a>`).join('');
    const tab = M.$('#tabbar');
    if (tab) tab.innerHTML = NAV.map((n) => `<a class="tab" href="#${n.path}" ${cur === n.path ? 'aria-current="page"' : ''}>
      ${M.icon[n.icon]}<span>${n.ar}</span></a>`).join('');
    const title = M.$('#topbar-title');
    const found = NAV.find((n) => n.path === cur);
    if (title) title.innerHTML = found ? `<span class="station">${found.ar}</span><span class="latin">${found.en}</span>` : `<span class="station">مسار</span><span class="latin">MASAR</span>`;
    const undo = M.$('#undo-btn');
    if (undo) { undo.disabled = !M.canUndo(); undo.title = M.canUndo() ? `تراجع: ${M.lastAction()}` : 'مفيش تغيير تتراجعي عنه'; }
  };

  M.render = () => {
    const s = S();
    const main = M.$('#main');
    const cur = route();

    if (!s.onboarded) {
      document.body.classList.add('onboarding');
      main.innerHTML = M.onboarding.html();
      renderNav();
      return;
    }
    document.body.classList.remove('onboarding');

    const view = {
      '/space': M.views.space, '/direction': M.views.direction, '/work': M.views.work,
      '/time': M.views.time, '/progress': M.views.progress, '/intelligence': M.views.intel,
      '/settings': M.views.settings,
    }[cur] || M.views.space;

    main.innerHTML = view();
    renderNav();
    M.copilot.ctx = cur;
    if (M.copilot.isOpen()) M.copilot.render();
    const search = M.$('#work-search');
    if (search) {
      search.oninput = () => { M.workFilter.q = search.value; const v = M.state.ui.workView; M.render(); const again = M.$('#work-search'); if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); } };
    }
  };

  /* ---------------- actions ---------------- */
  const A = {};

  A['go'] = (el) => { location.hash = '#' + el.dataset.route; };
  A['close-sheet'] = () => M.closeSheet();
  A['close-copilot'] = () => M.copilot.close();
  A['undo'] = () => { if (M.canUndo()) M.undo(); else M.toast('مفيش تغيير تتراجعي عنه'); };
  A['open-copilot'] = (el) => M.copilot.open(el.dataset.mode || 'plan');
  A['copilot-mode'] = (el) => { M.copilot.mode = el.dataset.v; M.copilot.render(); };

  /* onboarding */
  A['onb-domain'] = (el) => { const v = el.dataset.v; const d = M.onb.draft; d.domains = d.domains.includes(v) ? d.domains.filter((x) => x !== v) : d.domains.concat(v); M.render(); };
  A['onb-all'] = () => { const d = M.onb.draft; d.domains = d.domains.length === 5 ? [] : ['personal', 'study', 'work', 'projects', 'time']; M.render(); };
  A['onb-challenge'] = (el) => { M.onb.draft.challenge = el.dataset.v; M.render(); };
  A['onb-c-day'] = (el) => { const b = el; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); };
  A['onb-add-commitment'] = () => {
    const title = M.$('#onb-c-title').value.trim();
    const days = M.$$('#onb-c-title') && Array.from(document.querySelectorAll('.chip[aria-pressed="true"][data-act="onb-c-day"]')).map((b) => Number(b.dataset.v));
    if (!title) { M.toast('اكتبي اسم الالتزام'); return; }
    if (!days.length) { M.toast('اختاري الأيام'); return; }
    M.onb.draft.commitments.push({ id: M.uid('c'), title, days, start: M.$('#onb-c-start').value, end: M.$('#onb-c-end').value });
    M.render();
  };
  A['onb-del-commitment'] = (el) => { M.onb.draft.commitments.splice(Number(el.dataset.i), 1); M.render(); };
  A['onb-add-window'] = () => {
    const start = M.$('#onb-w-start').value, end = M.$('#onb-w-end').value;
    if (M.toMin(end) <= M.toMin(start)) { M.toast('وقت النهاية بعد البداية'); return; }
    M.onb.draft.windows.push({ day: Number(M.$('#onb-w-day').value), start, end });
    M.render();
  };
  A['onb-del-window'] = (el) => { M.onb.draft.windows.splice(Number(el.dataset.i), 1); M.render(); };
  A['onb-add-goal'] = () => {
    const title = M.$('#onb-g-title').value.trim();
    if (!title) { M.toast('اكتبي الهدف'); return; }
    M.onb.draft.goals.push({ title, targetDate: M.$('#onb-g-date').value, domain: M.$('#onb-g-domain').value });
    M.render();
  };
  A['onb-del-goal'] = (el) => { M.onb.draft.goals.splice(Number(el.dataset.i), 1); M.render(); };
  A['onb-pref'] = (el) => { const k = el.dataset.v; const d = M.onb.draft; d.prefs[k] = !d.prefs[k]; M.render(); };
  A['onb-back'] = () => { M.onb.step = Math.max(1, M.onb.step - 1); M.render(); };
  A['onb-next'] = () => {
    const d = M.onb.draft;
    if (M.onb.step === 1 && !d.domains.length) { M.toast('اختاري مجال واحد على الأقل، أو تخطّي'); return; }
    if (M.onb.step === 6) { M.onboarding.finish(false); return; }
    M.onb.step += 1; M.render();
  };
  A['onb-skip'] = () => M.onboarding.finish(true);

  /* capture */
  A['add-dir'] = () => M.forms.dir();
  A['edit-dir'] = (el) => M.forms.dir({ id: el.dataset.id });
  A['add-goal'] = (el) => M.forms.goal({ dir: el && el.dataset.dir });
  A['edit-goal'] = (el) => M.forms.goal({ id: el.dataset.id });
  A['add-milestone'] = (el) => M.forms.milestone(el.dataset.goal);
  A['add-project'] = (el) => M.forms.project(el.dataset.goal);
  A['add-task'] = (el) => M.forms.task({ project: el && el.dataset.project, goal: el && el.dataset.goal });
  A['edit-task'] = (el) => M.forms.task({ id: el.dataset.id });
  A['open-task'] = (el) => M.forms.taskDetail(el.dataset.id);
  A['open-project'] = (el) => {
    const p = M.projectSheet(el.dataset.id); if (!p) return;
    M.sheet({ title: p.title, sub: p.sub, body: p.body, foot: p.foot, wide: true });
  };
  A['add-block'] = (el) => M.forms.block(el && el.dataset.date);
  A['open-windows'] = () => M.forms.window();
  A['open-commitments'] = () => M.forms.commitment();
  A['del-window'] = (el) => M.mutate('حذف نافذة وقت', (s) => { s.profile.windows.splice(Number(el.dataset.i), 1); });
  A['del-commitment'] = (el) => M.mutate('حذف التزام', (s) => { s.profile.commitments = s.profile.commitments.filter((c) => c.id !== el.dataset.id); });
  A['add-habit'] = () => {
    M.sheet({
      title: 'عادة جديدة', body: `<div class="field"><label for="h-t">اسم العادة</label><input class="input" id="h-t" placeholder="مثال: مشي ٢٠ دقيقة"></div>`,
      foot: `<button class="btn" id="h-s">أضيفي</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => { M.$('#h-s').onclick = () => { const t = M.$('#h-t').value.trim(); if (!t) return; M.closeSheet(); M.add.habit({ title: t }); }; },
    });
  };

  /* tasks */
  A['toggle-task'] = (el) => {
    const t = M.q.task(el.dataset.id); if (!t) return;
    const wasDone = t.status === 'done';
    M.setTaskStatus(t.id, wasDone ? 'todo' : 'done');
    M.toast(wasDone ? 'رجعت مفتوحة' : 'اتعلمت خلصت', { label: 'تراجع', run: () => M.undo() });
  };
  A['set-doing'] = (el) => { M.setTaskStatus(el.dataset.id, 'doing'); M.toast('اتحولت لشغّالة'); };
  A['toggle-ms'] = (el) => M.mutate('تحديث مرحلة', (s) => { const m = s.milestones.find((x) => x.id === el.dataset.id); if (m) m.done = !m.done; });
  A['toggle-habit'] = (el) => M.mutate('تسجيل عادة', (s) => {
    const h = s.habits.find((x) => x.id === el.dataset.id); if (!h) return;
    h.marks = h.marks || {}; if (h.marks[el.dataset.date]) delete h.marks[el.dataset.date]; else h.marks[el.dataset.date] = true;
  });
  A['start-focus'] = (el) => { M.closeSheet(); M.copilot.close(); M.focus.start(el.dataset.id); };
  A['book-task'] = (el) => { M.closeSheet(); M.forms.block(M.today()); setTimeout(() => { const sel = M.$('#b-task'); if (sel) sel.value = el.dataset.id; }, 30); };
  A['postpone-task'] = (el) => {
    const t = M.q.task(el.dataset.id); if (!t) return;
    M.sheet({
      title: 'تأجيل مهمة', sub: `«${t.title}» · اتأجلت ${M.times(t.postponed || 0)}`,
      body: `<div class="stack">
        <div class="notice">${M.icon.alert}<span>التأجيل مش حل لوحده. لو بتتأجل كتير، السبب غالبًا حجمها أو غموضها.</span></div>
        <div class="row wrap" style="gap:6px">
          <button class="btn ghost small" data-act="do-postpone" data-id="${t.id}" data-days="1">بكرة</button>
          <button class="btn ghost small" data-act="do-postpone" data-id="${t.id}" data-days="3">بعد ٣ أيام</button>
          <button class="btn ghost small" data-act="do-postpone" data-id="${t.id}" data-days="7">بعد أسبوع</button>
        </div>
        <button class="btn small" data-act="explore-postpone" data-id="${t.id}">خلينا نشوف السبب مع بعض</button>
      </div>`,
      foot: `<button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
    });
  };
  A['do-postpone'] = (el) => { M.closeSheet(); M.postpone(el.dataset.id, Number(el.dataset.days)); M.toast('اتأجلت', { label: 'تراجع', run: () => M.undo() }); };

  /* work filters */
  A['work-status'] = (el) => { M.workFilter.status = el.dataset.v; M.render(); };
  A['work-domain'] = (el) => { M.workFilter.domain = el.dataset.v; M.render(); };
  A['work-view'] = (el) => M.mutate('طريقة العرض', (s) => { s.ui.workView = el.dataset.v; });

  /* time */
  A['time-view'] = (el) => M.mutate('عرض الوقت', (s) => { s.ui.timeView = el.dataset.v; s.ui.timeDate = s.ui.timeDate || M.today(); });
  A['time-shift'] = (el) => M.mutate('تنقّل الوقت', (s) => {
    const n = Number(el.dataset.v); const cur = s.ui.timeDate || M.today();
    const v = s.ui.timeView || 'day';
    s.ui.timeDate = v === 'day' ? M.addDays(cur, n) : v === 'week' ? M.addDays(cur, 7 * n) : M.addDays(cur, 30 * n);
  });
  A['time-today'] = () => M.mutate('النهاردة', (s) => { s.ui.timeDate = M.today(); });
  A['time-day'] = (el) => M.mutate('فتح يوم', (s) => { s.ui.timeDate = el.dataset.date; s.ui.timeView = 'day'; });

  /* intelligence */
  A['open-reality'] = () => M.forms.reality(M.today());
  A['open-reschedule'] = (el) => M.forms.reschedule((el && el.dataset.date) || M.today());
  A['apply-reschedule'] = (el) => M.applyReschedule(el.dataset.date, el.dataset.key);
  A['open-conflict'] = () => M.forms.conflict();
  A['open-restart'] = () => { M.restartDecisions = {}; M.forms.restart(); };
  A['restart-decide'] = (el) => { M.restartDecisions = M.restartDecisions || {}; M.restartDecisions[el.dataset.id] = el.dataset.v; M.forms.restart(); };
  A['open-simulator'] = () => M.forms.simulator();
  A['open-decision'] = (el) => M.forms.decision(el.dataset.id);
  A['dismiss-insight'] = (el) => M.mutate('تجاهل ملاحظة', (s) => { s.ui.dismissed = (s.ui.dismissed || []).concat(el.dataset.key); });
  A['explore-postpone'] = (el) => { M.closeSheet(); M.postponeState = { taskId: el.dataset.id, step: 1, reason: '' }; M.forms.postponeExplore(el.dataset.id, 1); };
  A['pe-next'] = () => { const st = M.postponeState; if (!st) return; if (st.step === 3 && !st.reason.trim()) { M.toast('اكتبي أو اختاري سبب'); return; } st.step = st.step === 1 ? 3 : st.step + 1; M.forms.postponeExplore(st.taskId, st.step); };
  A['pe-reason'] = (el) => { if (M.postponeState) { M.postponeState.reason = el.dataset.v; M.forms.postponeExplore(M.postponeState.taskId, 3); const ta = M.$('#pe-reason'); if (ta) ta.value = el.dataset.v; } };
  A['pe-approve'] = () => {
    const st = M.postponeState; if (!st) return;
    const task = M.q.task(st.taskId); if (!task) return;
    const dec = M.decompose(task);
    const when = M.nextFreeDay(dec.parts[0].estimate);
    M.closeSheet();
    M.mutate('تقسيم مهمة متأجلة', (s) => {
      dec.parts.forEach((p) => s.tasks.push({ id: M.uid('t'), parentId: task.id, projectId: task.projectId || null, goalId: task.goalId || null, title: p.title, estimate: p.estimate, due: task.due || '', status: 'todo', priority: task.priority || 2, dependsOn: [], postponed: 0, domain: task.domain || 'other', kind: 'action', createdAt: M.today() }));
      s.blocks.push({ id: M.uid('b'), taskId: task.id, date: when, start: '18:00', dur: dec.parts[0].estimate, source: 'plan' });
      if (s.profile.prefs.learning) s.observations.push({ id: M.uid('o'), text: `«${task.title}» اتقسمت لخطوات بعد ${task.postponed || 2} تأجيلات.`, kind: 'postpone', at: M.today(), accepted: true });
    });
    M.postponeState = null;
    M.toast('اتعملت الخطوات واتحجز وقت', { label: 'تراجع', run: () => M.undo() });
  };
  A['open-goal'] = (el) => M.forms.goal({ id: el.dataset.goal });
  A['focus-goal'] = (el) => { M.closeSheet(); M.copilotPlan = { minutes: 180, date: M.today(), goalId: el.dataset.goal }; M.copilot.open('plan'); };
  A['go-intel-profile'] = () => { M.copilot.close(); location.hash = '#/intelligence'; setTimeout(() => { const n = M.$('#profile'); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); };

  /* copilot */
  A['think-kind'] = (el) => { M.copilotThink = el.dataset.v; M.copilot.render(); };
  A['exec-task'] = (el) => { M.copilotTask = el.dataset.v; M.copilot.render(); };
  A['apply-plan'] = () => M.applyPlan();
  A['apply-decompose'] = (el) => M.applyDecompose(el.dataset.id);
  A['decompose'] = (el) => { M.copilot.mode = 'execute'; M.copilotTask = el.dataset.id; M.copilot.open('execute'); };
  A['conflict'] = () => { M.copilot.close(); M.forms.conflict(); };
  A['plan'] = () => { M.copilot.mode = 'plan'; M.copilot.render(); };
  A['postpone'] = (el) => { M.postpone(el.dataset.id, Number(el.dataset.days) || 1); M.toast('اتأجلت', { label: 'تراجع', run: () => M.undo() }); };

  /* profile + data */
  A['edit-observation'] = (el) => M.forms.observation(el.dataset.id);
  A['del-observation'] = (el) => M.mutate('حذف ملاحظة', (s) => { s.observations = s.observations.filter((o) => o.id !== el.dataset.id); });
  A['learn-now'] = () => {
    if (!M.state.profile.prefs.learning) { M.toast('التعلّم مقفول من تفضيلاتك'); return; }
    const cands = M.learn();
    if (!cands.length) { M.toast('مفيش ملاحظات جديدة — البيانات لسه مش كفاية'); return; }
    M.mutate('تحديث ملاحظات التعلّم', (s) => {
      cands.forEach((c) => s.observations.push({ id: M.uid('o'), text: c.text, kind: c.kind, at: M.today(), accepted: false }));
    });
    M.toast(`اتضافت ${cands.length} ملاحظة من بياناتك`);
  };
  A['save-drift'] = () => {
    const d = M.estimateDrift(); if (!d.enough) return;
    M.mutate('حفظ ملاحظة التقدير', (s) => {
      s.observations.push({ id: M.uid('o'), text: `وقتك الفعلي ${d.pct > 0 ? 'أطول' : 'أقصر'} من تقديرك بحوالي ${Math.abs(d.pct)}% في ${d.n} جلسة.`, kind: 'estimate', at: M.today(), accepted: true });
    });
    M.toast('اتحفظت الملاحظة');
  };
  A['toggle-learning'] = () => M.mutate('تفضيل التعلّم', (s) => { s.profile.prefs.learning = !s.profile.prefs.learning; });
  A['toggle-proactive'] = () => M.mutate('تفضيل الاقتراحات', (s) => { s.profile.prefs.proactive = !s.profile.prefs.proactive; });
  A['toggle-copilot'] = () => M.mutate('تفضيل المساعد', (s) => { s.profile.prefs.copilot = !s.profile.prefs.copilot; });
  A['seed'] = () => { M.seedDemo(); M.toast('اتضافت بيانات تجريبية (تحذفيها من الإعدادات)', { label: 'تراجع', run: () => M.undo() }); };
  A['clear-demo'] = () => M.confirm({ title: 'حذف البيانات التجريبية؟', body: 'هتتشال كل البيانات اللي اتضافت كمثال، وبياناتك الحقيقية هتفضل.', yes: 'احذف' }).then((ok) => { if (ok) { M.clearDemo(); M.toast('اتحذفت البيانات التجريبية', { label: 'تراجع', run: () => M.undo() }); } });
  A['export-data'] = () => {
    const data = JSON.stringify(Object.assign({}, M.state, { log: [] }), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `masar-${M.today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    M.toast('اتنزلت نسخة من بياناتك');
  };
  A['import-data'] = () => {
    M.sheet({
      title: 'استيراد نسخة', sub: 'الصق محتوى ملف JSON اللي صدّرتيه.',
      body: `<div class="field"><label for="i-data">البيانات</label><textarea class="textarea" id="i-data" placeholder='{"v":1,...}' style="min-height:160px"></textarea></div>`,
      foot: `<button class="btn" id="i-save">استورد</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#i-save').onclick = () => {
          try {
            const parsed = JSON.parse(M.$('#i-data').value);
            if (!parsed || !Array.isArray(parsed.tasks)) throw new Error('bad');
            M.mutate('استيراد بيانات', (s) => { const keep = s.log; Object.assign(s, Object.assign(M.blank(), parsed)); s.log = keep; s.onboarded = true; });
            M.closeSheet(); M.toast('اتستوردت البيانات');
          } catch (e) { M.toast('الملف مش صالح'); }
        };
      },
    });
  };
  A['reset-all'] = () => M.confirm({ title: 'مسح كل حاجة؟', body: 'كل بياناتك هتتشال من المتصفح. مش هينفع نرجّعها بعد ما تقفلي الصفحة.', danger: true, yes: 'امسح كل حاجة' }).then((ok) => {
    if (!ok) return;
    localStorage.removeItem('masar.state.v1');
    M.state = M.blank();
    M.onb.reset();
    M.save(); M.render();
    location.hash = '#/space';
    M.toast('بدأنا من الأول');
  });

  /* focus */
  A['focus-toggle'] = () => M.focus.toggle();
  A['focus-complete'] = () => M.focus.finish(true);
  A['focus-exit'] = () => M.focus.exit();
  A['make-review'] = () => M.makeReview();

  /* ---------------- event wiring ---------------- */
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (['work-search', 'set-frequency', 'plan-minutes', 'plan-date', 'plan-goal', 'think-task', 'exec-task', 'onb-name', 'onb-freq'].includes(act)) return;
    const fn = A[act];
    if (!fn) { return; }
    ev.preventDefault();
    fn(el, ev);
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'set-frequency') { M.mutate('وتيرة الملاحظات', (s) => { s.profile.prefs.frequency = el.value; }); }
    if (act === 'plan-minutes' || act === 'plan-date' || act === 'plan-goal') {
      M.copilotPlan = Object.assign({ minutes: 120, date: M.today(), goalId: '' }, M.copilotPlan || {});
      if (act === 'plan-minutes') M.copilotPlan.minutes = Math.max(15, Number(el.value) || 60);
      if (act === 'plan-date') M.copilotPlan.date = el.value || M.today();
      if (act === 'plan-goal') M.copilotPlan.goalId = el.value;
      M.copilot.render();
    }
    if (act === 'think-task' && el.value) { M.thinkSel = el.value; M.copilotThink = 'should-postpone'; M.copilot.render(); M.copilotThink = 'should-postpone'; }
    if (act === 'exec-task') { M.copilotTask = el.value; M.copilot.render(); }
    if (act === 'onb-freq') { M.onb.draft.prefs.frequency = el.value; }
  });

  document.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-act="onb-name"]');
    if (el) M.onb.draft.name = el.value;
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (M.sheetOpen()) { M.closeSheet(); return; }
      if (M.copilot.isOpen()) { M.copilot.close(); return; }
    }
    if (ev.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      const s = M.$('#work-search');
      if (s) { ev.preventDefault(); s.focus(); }
    }
  });

  window.addEventListener('scroll', () => {
    const tb = M.$('#topbar'); if (tb) tb.classList.toggle('stuck', window.scrollY > 6);
  }, { passive: true });

  window.addEventListener('hashchange', () => { M.render(); window.scrollTo({ top: 0 }); });

  /* ---------------- boot ---------------- */
  M.load();
  if (!M.state.onboarded && !location.hash) location.hash = '#/space';
  M.markSeen();
  M.render();
  if (M.state.profile.prefs.proactive && M.state.onboarded) {
    const n = M.computeInsights().length;
    if (n) setTimeout(() => M.toast(`${n} ملاحظة من مسار مستنياكي في ذكاء مسار`, { label: 'شوفيهم', run: () => { location.hash = '#/intelligence'; } }), 1800);
  }
})(window);
