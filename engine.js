/* MASAR — engine: capacity, priority, insights, conflicts, planning, rescheduling */
(function (w) {
  const M = w.M;
  const S = () => M.state;

  /* ---------------- capacity ---------------- */
  const overlap = (a1, a2, b1, b2) => Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));

  M.capacity = (iso) => {
    const wd = M.weekday(iso);
    const wins = (S().profile.windows || []).filter((x) => x.day === wd);
    const fixed = M.q.commitmentsOn(iso);
    const blocks = M.q.blocksOn(iso);
    let windowMin = 0, fixedMin = 0, planMin = 0;
    const conflicts = [];
    wins.forEach((win) => {
      const ws = M.toMin(win.start), we = M.toMin(win.end);
      if (we <= ws) return;
      windowMin += we - ws;
      fixed.forEach((c) => { fixedMin += overlap(ws, we, M.toMin(c.start), M.toMin(c.end)); });
      blocks.forEach((b) => { planMin += overlap(ws, we, M.toMin(b.start), M.toMin(b.start) + (b.dur || 0)); });
    });
    blocks.forEach((b) => {
      const bs = M.toMin(b.start), be = bs + (b.dur || 0);
      fixed.forEach((c) => {
        if (overlap(bs, be, M.toMin(c.start), M.toMin(c.end)) > 0) conflicts.push({ kind: 'fixed', block: b, fixed: c });
      });
      blocks.forEach((o) => {
        if (o.id !== b.id && overlap(bs, be, M.toMin(o.start), M.toMin(o.start) + (o.dur || 0)) > 0) {
          if (!conflicts.some((x) => x.kind === 'block' && x.pair && x.pair.includes(b.id) && x.pair.includes(o.id))) {
            conflicts.push({ kind: 'block', pair: [b.id, o.id], block: b, other: o });
          }
        }
      });
    });
    const blockTotal = blocks.reduce((a, b) => a + (b.dur || 0), 0);
    const unwindowed = Math.max(0, blockTotal - planMin);
    const free = Math.max(0, windowMin - fixedMin - planMin);
    return {
      iso, windowMin, fixedMin, planMin, free, conflicts, blockTotal, unwindowed,
      known: windowMin > 0,
      windows: wins, fixed, blocks,
    };
  };

  M.capacityRange = (fromISO, days) => {
    let total = 0, used = 0, known = false;
    for (let i = 0; i < days; i++) {
      const c = M.capacity(M.addDays(fromISO, i));
      if (c.known) known = true;
      total += c.windowMin; used += c.fixedMin + c.planMin;
    }
    return { total, used, free: Math.max(0, total - used), known, days };
  };

  /* ---------------- priority engine ---------------- */
  M.scoreTask = (t) => {
    const s = S();
    const goal = t.goalId ? M.q.goal(t.goalId) : null;
    const f = [];
    // 1. goal importance
    const weight = goal ? goal.weight || 2 : 0;
    f.push({ k: 'goal', label: 'أهمية الهدف', pts: goal ? weight * 8 : 4, why: goal ? `«${goal.title}» أهميته عندك ${weight}/3` : 'مش مربوطة بهدف، فأهميتها غير محددة' });
    // 2. deadline proximity
    let dPts = 2, dWhy = 'مفيش موعد نهائي محدد';
    if (t.due) {
      const n = M.diffDays(t.due, M.today());
      if (n < 0) { dPts = 30; dWhy = `متأخرة ${M.days(n)} عن موعدها (${M.fmtDate(t.due)})`; }
      else if (n === 0) { dPts = 27; dWhy = 'موعدها النهاردة'; }
      else if (n === 1) { dPts = 24; dWhy = 'موعدها بكرة'; }
      else if (n <= 3) { dPts = 19; dWhy = `فاضل ${M.days(n)} على موعدها`; }
      else if (n <= 7) { dPts = 13; dWhy = `فاضل ${M.days(n)} على موعدها`; }
      else if (n <= 14) { dPts = 7; dWhy = `فاضل ${M.days(n)} على موعدها`; }
      else { dPts = 3; dWhy = `موعدها بعيد (${M.fmtDate(t.due)})`; }
    }
    f.push({ k: 'due', label: 'قرب الموعد', pts: dPts, why: dWhy });
    // 3. postponement
    const pc = t.postponed || 0;
    f.push({ k: 'postpone', label: 'اتأجلت قبل كده', pts: Math.min(12, pc * 4), why: pc ? `اتأجلت ${M.times(pc)}` : 'ما اتأجلتش' });
    // 4. unblocks others
    const dependents = s.tasks.filter((x) => (x.dependsOn || []).includes(t.id) && x.status !== 'done');
    f.push({ k: 'blocks', label: 'بتفتح شغل تاني', pts: Math.min(12, dependents.length * 6), why: dependents.length ? `${dependents.length} مهمة مستنية تخلص` : 'مفيش مهام مستنية عليها' });
    // 5. user priority
    f.push({ k: 'prio', label: 'أولويتك', pts: ((t.priority || 2) - 1) * 5, why: `حطيتها أولوية ${t.priority || 2}/3` });
    // 6. capacity fit today
    const cap = M.capacity(M.today());
    let cPts = 0, cWhy = 'مفيش نوافذ وقت مسجّلة النهاردة';
    if (cap.known) {
      if ((t.estimate || 0) <= cap.free) { cPts = 8; cWhy = `مدتها ${M.dur(t.estimate)} وفي ${M.dur(cap.free)} فاضيين النهاردة`; }
      else if ((t.estimate || 0) <= cap.free * 1.6) { cPts = 3; cWhy = `أطول من الوقت الفاضي النهاردة (${M.dur(cap.free)}) بس ممكن تنقسم`; }
      else { cPts = -6; cWhy = `مدتها ${M.dur(t.estimate)} والوقت الفاضي النهاردة ${M.dur(cap.free)}`; }
    }
    f.push({ k: 'fit', label: 'ملاءمة الوقت المتاح', pts: cPts, why: cWhy });
    // 7. goal momentum
    if (goal) {
      const prog = M.q.goalProgress(goal);
      let gPts = 0, gWhy = 'الهدف لسه من غير تقدّم مسجّل';
      if (!prog.empty && goal.targetDate) {
        const days = M.diffDays(goal.targetDate, M.today());
        if (days >= 0 && prog.pct < 60 && days <= 30) { gPts = 5; gWhy = `الهدف ${prog.pct}% وفاضل ${days} يوم على ${M.fmtDate(goal.targetDate)}`; }
        else { gWhy = `تقدّم الهدف ${prog.pct}%`; }
      }
      f.push({ k: 'momentum', label: 'زخم الهدف', pts: gPts, why: gWhy });
    }
    const total = f.reduce((a, x) => a + x.pts, 0);
    const top = f.filter((x) => x.pts > 0).sort((a, b) => b.pts - a.pts).slice(0, 3);
    return { total, factors: f, top };
  };

  M.rankedTasks = (filter) => M.q.openTasks()
    .filter((t) => (filter ? filter(t) : true))
    .map((t) => ({ task: t, score: M.scoreTask(t) }))
    .sort((a, b) => b.score.total - a.score.total);

  M.nextBest = () => {
    const ranked = M.rankedTasks();
    if (!ranked.length) return null;
    const best = ranked[0];
    const cap = M.capacity(M.today());
    const alternatives = ranked.slice(1, 3).map((r) => r.task);
    return { task: best.task, score: best.score, alternatives, cap };
  };

  /* ---------------- reality check ---------------- */
  M.realityCheck = (iso) => {
    const day = iso || M.today();
    const cap = M.capacity(day);
    const week = M.capacityRange(day, 7);
    const planned = cap.planMin;
    const load = planned + M.q.dueOn(day).filter((t) => !M.q.blocksOn(day).some((b) => b.taskId === t.id)).reduce((a, t) => a + (t.estimate || 0), 0);
    const overload = Math.max(0, load - (cap.windowMin - cap.fixedMin));
    return {
      day, cap, week, planned, load, overload, unwindowed: cap.unwindowed,
      over: overload > 0, known: cap.known,
      conflicts: cap.conflicts,
      ratio: cap.windowMin - cap.fixedMin > 0 ? load / (cap.windowMin - cap.fixedMin) : 0,
    };
  };

  /* ---------------- goal conflict detector ---------------- */
  M.goalConflicts = () => {
    const goals = M.q.activeGoals();
    const horizon = M.capacityRange(M.today(), 14);
    const out = [];
    const demand = goals.map((g) => {
      const tasks = S().tasks.filter((t) => t.goalId === g.id && t.status !== 'done' && t.status !== 'dropped');
      const mins = tasks.reduce((a, t) => a + (t.estimate || 0), 0);
      const nearest = tasks.map((t) => t.due).filter(Boolean).sort()[0] || g.targetDate || '';
      return { goal: g, mins, tasks: tasks.length, nearest };
    }).sort((a, b) => b.mins - a.mins);
    for (let i = 0; i < demand.length; i++) {
      for (let j = i + 1; j < demand.length; j++) {
        const a = demand[i], b = demand[j];
        if (!a.mins || !b.mins) continue;
        const share = horizon.free ? (a.mins + b.mins) / horizon.free : 0;
        const near = a.nearest && b.nearest && Math.abs(M.diffDays(a.nearest, b.nearest)) <= 5;
        if (share > 0.85 || near) {
          out.push({
            a, b, share, near,
            why: horizon.known
              ? `محتاجين مع بعض ${M.dur(a.mins + b.mins)} والوقت الفاضي في أسبوعين ${M.dur(horizon.free)}`
              : `محتاجين مع بعض ${M.dur(a.mins + b.mins)}، ومفيش نوافذ وقت مسجّلة أحسب عليها`,
          });
        }
      }
    }
    return out.slice(0, 4);
  };

  /* ---------------- life load map ---------------- */
  M.lifeLoad = () => {
    const rows = {};
    M.q.openTasks().forEach((t) => {
      const g = t.goalId ? M.q.goal(t.goalId) : null;
      const dom = (g && g.domain) || t.domain || 'other';
      rows[dom] = (rows[dom] || 0) + (t.estimate || 0);
    });
    const total = Object.values(rows).reduce((a, b) => a + b, 0);
    return Object.entries(rows).map(([dom, min]) => ({ dom, min, pct: total ? Math.round((min / total) * 100) : 0 }))
      .sort((a, b) => b.min - a.min);
  };

  /* ---------------- rescheduling options ---------------- */
  M.rescheduleOptions = (iso) => {
    const day = iso || M.today();
    const rc = M.realityCheck(day);
    const blocks = M.q.blocksOn(day).slice().sort((a, b) => M.toMin(a.start) - M.toMin(b.start));
    const scored = blocks.map((b) => {
      const t = M.q.task(b.taskId);
      return { block: b, task: t, score: t ? M.scoreTask(t).total : 0 };
    }).sort((a, b) => a.score - b.score);
    const free = Math.max(0, rc.cap.windowMin - rc.cap.fixedMin);
    const keep = [];
    let used = 0;
    scored.slice().sort((a, b) => b.score - a.score).forEach((x) => {
      if (used + (x.block.dur || 0) <= free) { keep.push(x); used += x.block.dur || 0; }
    });
    const moveOut = scored.filter((x) => !keep.includes(x));
    const options = [];
    options.push({
      key: 'A', title: 'احمي أقرب موعد نهائي',
      why: 'تسيب النهاردة للمهام اللي موعدها أقرب، وتنقل الباقي لأقرب يوم فيه وقت فاضي.',
      moves: moveOut.map((x) => ({ block: x.block, task: x.task, to: M.nextFreeDay(x.block.dur) })),
      stays: keep.map((x) => ({ block: x.block, task: x.task })),
    });
    options.push({
      key: 'B', title: 'وزّع على ٣ أيام',
      why: 'تقسّم الحمل على أكتر من يوم بدل ما تكدّسي كل حاجة في يوم واحد.',
      moves: moveOut.map((x, i) => ({ block: x.block, task: x.task, to: M.nextFreeDay(x.block.dur, i + 1) })),
      stays: keep.map((x) => ({ block: x.block, task: x.task })),
    });
    options.push({
      key: 'C', title: 'أجّل الأقل أهمية',
      why: 'تنقلي أقل المهام أهمية لأسبوع قدام وتفضي النهاردة للمهم.',
      moves: moveOut.map((x) => ({ block: x.block, task: x.task, to: M.nextFreeDay(x.block.dur, 7) })),
      stays: keep.map((x) => ({ block: x.block, task: x.task })),
    });
    return { day, rc, options, anything: blocks.length > 0 };
  };

  M.nextFreeDay = (dur, minOffset) => {
    for (let i = 1; i <= 21; i++) {
      const iso = M.addDays(M.today(), i + (minOffset || 0));
      const c = M.capacity(iso);
      if (c.known && c.free >= (dur || 0)) return iso;
    }
    return M.addDays(M.today(), 1 + (minOffset || 0));
  };

  /* ---------------- restart protocol ---------------- */
  M.restartPlan = () => {
    const overdue = M.q.overdue().sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    return {
      overdue,
      count: overdue.length,
      totalMin: overdue.reduce((a, t) => a + (t.estimate || 0), 0),
      week: M.capacityRange(M.today(), 7),
    };
  };

  /* ---------------- learning: estimates vs actual ---------------- */
  M.estimateDrift = () => {
    const done = S().sessions.filter((x) => x.actual && x.planned);
    if (done.length < 2) return { enough: false, n: done.length };
    const ratios = done.map((x) => x.actual / x.planned);
    const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    const perTask = {};
    done.forEach((x) => { (perTask[x.taskId] = perTask[x.taskId] || []).push(x.actual / x.planned); });
    return { enough: true, n: done.length, avg, pct: Math.round((avg - 1) * 100), perTask };
  };

  /* ---------------- learning engine: candidate observations ---------------- */
  M.learn = () => {
    const s = S();
    const have = new Set((s.observations || []).map((o) => o.kind + '|' + o.text));
    const out = [];
    const push = (kind, text) => { if (!have.has(kind + '|' + text)) out.push({ kind, text }); };

    const drift = M.estimateDrift();
    if (drift.enough) push('estimate', `وقتك الفعلي ${drift.pct > 0 ? 'أطول' : 'أقصر'} من تقديرك بحوالي ${Math.abs(drift.pct)}% في ${drift.n} جلسة.`);

    const post = M.q.openTasks().filter((t) => (t.postponed || 0) >= 2).sort((a, b) => b.postponed - a.postponed)[0];
    if (post) push('postpone', `«${post.title}» أكتر مهمة اتأجلت عندك (${M.times(post.postponed)}).`);

    const sessions = s.sessions.filter((x) => x.started);
    if (sessions.length >= 3) {
      const hours = sessions.map((x) => new Date(x.started).getHours());
      const counts = {};
      hours.forEach((h) => { counts[h] = (counts[h] || 0) + 1; });
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (top) push('pattern', `أغلب جلسات تركيزك بتبدأ حوالي ${M.hourLabel(Number(top[0]))} (${top[1]} من ${sessions.length}).`);
      const avg = sessions.reduce((a, x) => a + (x.actual || 0), 0) / sessions.length;
      push('pattern', `متوسط جلسة التركيز عندك ${M.dur(avg)}.`);
    }
    const cap = M.capacityRange(M.today(), 7);
    if (cap.known && cap.total > 0) {
      const usedPct = Math.round((cap.used / cap.total) * 100);
      if (usedPct > 85) push('pattern', `وقتك الأسبوع ده محجوز بنسبة ${usedPct}% من نوافذ التركيز.`);
    }
    return out.slice(0, 4);
  };

  /* ---------------- insights (ambient) ---------------- */
  M.computeInsights = () => {
    const out = [];
    const t = M.today();
    const rc = M.realityCheck(t);
    const cap = rc.cap;

    if (rc.known && rc.over) {
      out.push({
        key: `overload-${t}`, kind: 'capacity', sev: 'high',
        text: `النهاردة محمّل أكتر من وقتك: مخطط ${M.dur(rc.load)} والوقت المتاح ${M.dur(cap.windowMin - cap.fixedMin)}.`,
        why: `الزيادة ${M.dur(rc.overload)}. حسبتها من نوافذ التركيز المسجّلة عندك (${M.dur(cap.windowMin)}) ناقص الالتزامات الثابتة (${M.dur(cap.fixedMin)}) والمهام المحجوزة.`,
        acts: ['reality', 'reschedule'],
      });
    }
    if (!cap.known) {
      out.push({
        key: `no-window-${t}`, kind: 'setup',
        text: 'مفيش نوافذ وقت مسجّلة النهاردة، فمش قادر أحسب الحمل الحقيقي.',
        why: 'سجّلي وقت التركيز المتاح في الإعدادات أو الأونبوردينج، وأنا أحسب التحميل والزيادة.',
        acts: ['settings'],
      });
    }
    const postponed = M.q.openTasks().filter((x) => (x.postponed || 0) >= 2).sort((a, b) => b.postponed - a.postponed);
    if (postponed.length) {
      const p = postponed[0];
      out.push({
        key: `postpone-${p.id}-${p.postponed}`, kind: 'postpone', sev: 'high',
        text: `لاحظت إن «${p.title}» اتأجلت ${M.times(p.postponed)}. في حاجة مخلياكي صعب تبدأي؟`,
        why: 'الملاحظة من سجل التأجيل عندك بس. مش عارف السبب، ومش هفترضه.',
        acts: ['explore-postpone', 'dismiss'], taskId: p.id,
      });
    }
    const overdue = M.q.overdue();
    if (overdue.length) {
      out.push({
        key: `overdue-${t}-${overdue.length}`, kind: 'overdue', sev: 'high',
        text: `عندك ${overdue.length} مهمة فات موعدها (${M.dur(overdue.reduce((a, x) => a + (x.estimate || 0), 0))} تقديري).`,
        why: 'مش هنقلهم كلهم للنهاردة لوحدي. لازم تراجعي كل واحدة تقرري: تكمّلي، تأجّلي، أو تسيبيها.',
        acts: ['restart', 'dismiss'],
      });
    }
    const neglected = M.q.activeGoals().filter((g) => {
      const tasks = S().tasks.filter((x) => x.goalId === g.id);
      const done = tasks.filter((x) => x.status === 'done' && x.doneAt);
      const last = done.map((x) => x.doneAt).sort().pop();
      return tasks.length > 0 && (!last || M.diffDays(t, last.slice(0, 10)) > 14);
    });
    if (neglected.length) {
      out.push({
        key: `neglect-${neglected[0].id}-${t}`, kind: 'neglect',
        text: `هدف «${neglected[0].title}» من غير أي تقدّم مسجّل من أكتر من أسبوعين.`,
        why: 'بصيت على تواريخ إكمال مهامه. مش معناها إنه مش مهم، معناها إنه مش بيتحرك.',
        acts: ['open-goal', 'dismiss'], goalId: neglected[0].id,
      });
    }
    const drift = M.estimateDrift();
    if (drift.enough && Math.abs(drift.pct) >= 20) {
      out.push({
        key: `drift-${drift.n}-${drift.pct}`, kind: 'estimate',
        text: `تقديراتك للوقت ${drift.pct > 0 ? 'أقل' : 'أكتر'} من الحقيقي بحوالي ${Math.abs(drift.pct)}% في ${drift.n} جلسات.`,
        why: 'مقارنة الوقت اللي خططته بالوقت الفعلي في جلسات التركيز. اقتراح قابل للتعديل، مش حكم عليك.',
        acts: ['profile', 'dismiss'],
      });
    }
    const conflicts = M.goalConflicts();
    if (conflicts.length) {
      out.push({
        key: `conflict-${conflicts[0].a.goal.id}-${conflicts[0].b.goal.id}`, kind: 'conflict',
        text: `هدفين بيتنافسوا على نفس الوقت: «${conflicts[0].a.goal.title}» و«${conflicts[0].b.goal.title}».`,
        why: conflicts[0].why + '. مش هقرر أنا أنهي أهم.',
        acts: ['conflict', 'dismiss'],
      });
    }
    const blocked = M.q.openTasks().filter((x) => (x.dependsOn || []).some((d) => { const p = M.q.task(d); return p && p.status !== 'done'; }));
    if (blocked.length) {
      const b = blocked[0];
      const dep = M.q.task((b.dependsOn || []).find((d) => { const p = M.q.task(d); return p && p.status !== 'done'; }));
      out.push({
        key: `blocked-${b.id}`, kind: 'blocked',
        text: `«${b.title}» واقفة على «${dep ? dep.title : 'مهمة تانية'}».`,
        why: 'في اعتماد مسجّل بين المهمتين، والمهمة اللي قبلها لسه مخلصتش.',
        acts: ['open-task', 'dismiss'], taskId: b.id,
      });
    }
    const seen = S().ui.dismissed || [];
    return out.filter((i) => !seen.includes(i.key)).slice(0, 5);
  };

  /* ---------------- plan proposal (copilot PLAN) ---------------- */
  M.planProposal = (opts) => {
    const day = opts.date || M.today();
    const budget = Math.max(15, Math.round(opts.minutes || 60));
    const ranked = M.rankedTasks((t) => !opts.goalId || t.goalId === opts.goalId);
    const items = []; let used = 0;
    for (const r of ranked) {
      const est = Math.min(r.task.estimate || 45, budget - used);
      if (est < 10) break;
      items.push({ task: r.task, mins: est, score: r.score });
      used += est;
      if (used >= budget - 5) break;
    }
    const cap = M.capacity(day);
    let cursor = null;
    if (cap.windows.length) {
      const win = cap.windows[0];
      cursor = M.toMin(win.start);
      const fixed = cap.fixed.map((c) => [M.toMin(c.start), M.toMin(c.end)]);
      items.forEach((it) => {
        fixed.forEach(([a, b]) => { if (cursor < b && cursor + it.mins > a) cursor = b; });
        it.start = M.toHHMM(cursor);
        cursor += it.mins;
      });
    }
    return {
      day, budget, items, used, cap, ranked,
      fits: cap.known ? used <= cap.free : null,
      assumptions: [
        cap.known ? `الوقت المتاح ${M.dur(cap.free)} محسوب من نوافذ التركيز والالتزامات المسجّلة.` : 'مفيش نوافذ وقت مسجّلة، فالجدولة دي مقترح عام من غير ساعات محددة.',
        'المدد تقديرية من اللي كتبتيه على كل مهمة، مش قياس.',
        'مفيش معلومات عن طاقتك النهاردة، فمش حسبت أي انخفاض فيها.',
      ],
    };
  };

  /* ---------------- decomposition (EXECUTE) ---------------- */
  M.decompose = (task) => {
    const est = task.estimate || 60;
    const base = task.title;
    const parts = [
      { title: `أوضّح المطلوب بالظبط في «${base}» (إيه الشكل النهائي)`, estimate: Math.max(10, Math.round(est * 0.15)) },
      { title: `أجمع اللي محتاجه لـ«${base}»`, estimate: Math.max(10, Math.round(est * 0.2)) },
      { title: `أعمل نسخة أولى من «${base}»`, estimate: Math.max(15, Math.round(est * 0.4)) },
      { title: `أراجع وأصلّح «${base}»`, estimate: Math.max(10, Math.round(est * 0.25)) },
    ];
    return { parts, total: parts.reduce((a, p) => a + p.estimate, 0) };
  };

  /* ---------------- think mode analyses ---------------- */
  M.think = (kind, params) => {
    const t = M.today();
    if (kind === 'progress') {
      const goals = M.q.activeGoals().map((g) => ({ goal: g, p: M.q.goalProgress(g) }));
      const stalled = goals.filter((x) => x.p.empty || x.p.pct < 25);
      const done7 = S().tasks.filter((x) => x.status === 'done' && x.doneAt && M.diffDays(t, x.doneAt.slice(0, 10)) <= 7).length;
      const facts = [
        `${M.q.activeGoals().length} أهداف نشطة، ${M.q.openTasks().length} مهمة مفتوحة.`,
        `آخر ٧ أيام: ${done7} مهمة خلصت.`,
        stalled.length ? `أهداف من غير حركة: ${stalled.map((x) => `«${x.goal.title}»`).join('، ')}.` : 'كل الأهداف فيها حركة مسجّلة.',
      ];
      const postponed = M.q.openTasks().filter((x) => (x.postponed || 0) >= 1);
      if (postponed.length) facts.push(`${postponed.length} مهمة اتأجلت مرة على الأقل.`);
      return {
        title: 'ليه التقدّم واقف؟',
        facts,
        assumptions: ['مفيش بيانات عن ظروفك بره مسار، فالتفسير هنا عن الشغل المسجّل بس.'],
        options: [
          { title: 'المهام كبيرة أوي', body: 'لو أكتر من مهمة اتأجلت، غالبًا الحجم أو الغموض هو السبب. الحل: تقسيم لمهام أصغر.' , act: 'decompose'},
          { title: 'الأهداف كتير على الوقت', body: 'لو الأهداف النشطة أكتر من طاقتك الأسبوعية، لازم تختاري واحد ياخد التركيز.' , act: 'conflict'},
          { title: 'الوقت مش محجوز', body: 'لو مفيش بلوكات في التقويم، المهام بتفضل نية مش خطة.' , act: 'plan'},
        ],
      };
    }
    if (kind === 'compare-goals') {
      const goals = M.q.activeGoals().map((g) => {
        const tasks = S().tasks.filter((x) => x.goalId === g.id && x.status !== 'done');
        return { goal: g, mins: tasks.reduce((a, x) => a + (x.estimate || 0), 0), count: tasks.length, nearest: tasks.map((x) => x.due).filter(Boolean).sort()[0] || g.targetDate };
      }).sort((a, b) => b.mins - a.mins).slice(0, 3);
      return {
        title: 'أنهي هدف يستحق تركيزك؟',
        facts: goals.map((x) => `«${x.goal.title}»: ${x.count} مهمة مفتوحة، ${M.dur(x.mins)}${x.nearest ? `، أقرب موعد ${M.fmtDate(x.nearest)}` : ''}.`),
        assumptions: ['الترتيب هنا مبني على الحمل والمواعيد، مش على قيمتك للأهداف. القرار ليكي.'],
        options: goals.map((x) => ({ title: x.goal.title, body: `${M.dur(x.mins)} شغل متبقي. لو اخترتيه، هحجز له وقت في الخطة.`, act: 'focus-goal', goalId: x.goal.id })),
      };
    }
    if (kind === 'should-postpone' && params && params.taskId) {
      const task = M.q.task(params.taskId);
      if (!task) return null;
      const sc = M.scoreTask(task);
      const dep = S().tasks.filter((x) => (x.dependsOn || []).includes(task.id) && x.status !== 'done');
      return {
        title: `تأجيل «${task.title}»؟`,
        facts: [
          `المدة التقديرية ${M.dur(task.estimate)}.`,
          task.due ? `موعدها ${M.fmtDate(task.due)} (${M.relDate(task.due)}).` : 'مفيش موعد نهائي محدد.',
          `اتأجلت ${task.postponed || 0} مرة.`,
          dep.length ? `${dep.length} مهمة مستنية عليها.` : 'مفيش مهام مستنية عليها.',
        ],
        assumptions: ['لو أجلتيها، مش هتتحرك لوحدها. لازم موعد جديد تحددي.'],
        options: [
          { title: 'أجّلها يوم', body: 'الموعد الجديد بكرة، وتفضل في قائمة الأولويات.', act: 'postpone', days: 1, taskId: task.id },
          { title: 'أجّلها أسبوع', body: 'تخرج من تركيز الأسبوع الجاي. مناسبة لو مش مرتبطة بموعد قريب.', act: 'postpone', days: 7, taskId: task.id },
          { title: 'قسّمها بدل التأجيل', body: 'لو السبب إنها كبيرة، التقسيم أنفع من التأجيل.', act: 'decompose', taskId: task.id },
        ],
      };
    }
    return null;
  };
})(window);
