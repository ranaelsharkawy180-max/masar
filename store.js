/* MASAR — store: state, persistence, undo, mutations, queries */
(function (w) {
  const M = w.M;
  const KEY = 'masar.state.v1';
  const LOG_MAX = 40;

  M.blank = () => ({
    v: 1,
    createdAt: new Date().toISOString(),
    onboarded: false,
    profile: {
      name: '', domains: [], challenge: '', commitments: [], windows: [],
      prefs: { proactive: true, frequency: 'calm', learning: true, copilot: true },
      startedAt: null, lastSeen: null, visits: 0,
    },
    dirs: [], goals: [], milestones: [], projects: [], tasks: [],
    blocks: [], sessions: [], habits: [], insights: [], observations: [],
    decisions: [], reviews: [],
    ui: { workView: 'list', timeView: 'day', timeDate: null, focusDate: null, dismissed: [] },
    log: [],
  });

  M.state = M.blank();

  /* ---------- persistence ---------- */
  M.load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        M.state = Object.assign(M.blank(), parsed);
        M.state.profile = Object.assign(M.blank().profile, parsed.profile || {});
        M.state.profile.prefs = Object.assign(M.blank().profile.prefs, (parsed.profile || {}).prefs || {});
        M.state.ui = Object.assign(M.blank().ui, parsed.ui || {});
      }
    } catch (e) { M.state = M.blank(); }
    return M.state;
  };
  M.save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(M.state)); }
    catch (e) { M.toast('مش قادر أحفظ في المتصفح. المساحة ممكن تكون مليانة.'); }
  };

  /* ---------- undo ---------- */
  const snap = () => JSON.stringify(Object.assign({}, M.state, { log: [] }));
  M.mutate = (label, fn) => {
    const before = snap();
    const out = fn(M.state);
    M.state.log.push({ at: Date.now(), label, before });
    if (M.state.log.length > LOG_MAX) M.state.log.shift();
    M.save();
    M.render();
    return out;
  };
  M.canUndo = () => M.state.log.length > 0;
  M.undo = () => {
    const entry = M.state.log.pop();
    if (!entry) return;
    const keepLog = M.state.log;
    const restored = JSON.parse(entry.before);
    restored.log = keepLog;
    M.state = restored;
    M.save(); M.render();
    M.toast(`تراجع: ${entry.label}`);
  };
  M.lastAction = () => (M.state.log.length ? M.state.log[M.state.log.length - 1].label : null);

  /* ---------- queries ---------- */
  const S = () => M.state;
  M.q = {
    dir: (id) => S().dirs.find((d) => d.id === id),
    goal: (id) => S().goals.find((g) => g.id === id),
    project: (id) => S().projects.find((p) => p.id === id),
    task: (id) => S().tasks.find((t) => t.id === id),
    milestone: (id) => S().milestones.find((m) => m.id === id),
    goalsOf: (dirId) => S().goals.filter((g) => g.dirId === dirId),
    projectsOf: (goalId) => S().projects.filter((p) => p.goalId === goalId),
    milestonesOf: (goalId) => S().milestones.filter((m) => m.goalId === goalId),
    tasksOfProject: (pid) => S().tasks.filter((t) => t.projectId === pid),
    subtasks: (id) => S().tasks.filter((t) => t.parentId === id),
    activeGoals: () => S().goals.filter((g) => g.status === 'active'),
    openTasks: () => S().tasks.filter((t) => t.status !== 'done' && t.status !== 'dropped'),
    doneTasks: () => S().tasks.filter((t) => t.status === 'done'),
    overdue: () => S().tasks.filter((t) => t.status !== 'done' && t.status !== 'dropped' && t.due && t.due < M.today()),
    dueOn: (iso) => S().tasks.filter((t) => t.status !== 'done' && t.status !== 'dropped' && t.due === iso),
    blocksOn: (iso) => S().blocks.filter((b) => b.date === iso),
    commitmentsOn: (iso) => {
      const wd = M.weekday(iso);
      return S().profile.commitments.filter((c) => (c.days || []).includes(wd));
    },
    domains: () => {
      const set = new Set(S().profile.domains || []);
      S().goals.forEach((g) => g.domain && set.add(g.domain));
      if (!set.size) ['study', 'work', 'personal'].forEach((d) => set.add(d));
      return Array.from(set);
    },
    goalProgress: (g) => {
      const ms = M.q.milestonesOf(g.id);
      const tasks = S().tasks.filter((t) => t.goalId === g.id && t.status !== 'dropped');
      const msDone = ms.filter((m) => m.done).length;
      const tDone = tasks.filter((t) => t.status === 'done').length;
      const total = ms.length + tasks.length;
      if (!total) return { pct: 0, msDone, msTotal: ms.length, tDone, tTotal: tasks.length, empty: true };
      return { pct: Math.round(((msDone + tDone) / total) * 100), msDone, msTotal: ms.length, tDone, tTotal: tasks.length };
    },
    projectProgress: (p) => {
      const ts = M.q.tasksOfProject(p.id).filter((t) => !t.parentId);
      if (!ts.length) return { pct: p.status === 'done' ? 100 : 0, done: 0, total: 0 };
      const done = ts.filter((t) => t.status === 'done').length;
      return { pct: Math.round((done / ts.length) * 100), done, total: ts.length };
    },
    taskDepth: (t) => (t.parentId ? 1 : 0),
  };

  /* ---------- domain meta ---------- */
  M.DOMAINS = {
    study: { ar: 'دراسة وتعلّم', color: 'var(--d-study)' },
    work: { ar: 'شغل ومهنة', color: 'var(--d-work)' },
    personal: { ar: 'حياة شخصية', color: 'var(--d-personal)' },
    health: { ar: 'صحة وطاقة', color: 'var(--d-health)' },
    projects: { ar: 'مشاريع', color: 'var(--d-projects)' },
    other: { ar: 'أخرى', color: 'var(--d-other)' },
  };
  M.domainAr = (k) => (M.DOMAINS[k] || M.DOMAINS.other).ar;
  M.domainColor = (k) => (M.DOMAINS[k] || M.DOMAINS.other).color;

  /* ---------- mutations (all go through mutate for undo) ---------- */
  M.add = {
    dir: (o) => M.mutate('إضافة اتجاه', (s) => { const d = Object.assign({ id: M.uid('dir'), createdAt: M.today(), title: 'اتجاه جديد' }, o); s.dirs.push(d); return d; }),
    goal: (o) => M.mutate('إضافة هدف', (s) => { const g = Object.assign({ id: M.uid('goal'), createdAt: M.today(), status: 'active', weight: 2, targetDate: '', domain: 'other' }, o); s.goals.push(g); return g; }),
    milestone: (o) => M.mutate('إضافة مرحلة', (s) => { const m = Object.assign({ id: M.uid('ms'), done: false, due: '' }, o); s.milestones.push(m); return m; }),
    project: (o) => M.mutate('إضافة مشروع', (s) => { const p = Object.assign({ id: M.uid('pr'), createdAt: M.today(), status: 'active', due: '' }, o); s.projects.push(p); return p; }),
    task: (o) => M.mutate('إضافة مهمة', (s) => { const t = Object.assign({ id: M.uid('t'), createdAt: M.today(), status: 'todo', estimate: 45, priority: 2, dependsOn: [], postponed: 0, domain: 'other', kind: 'task' }, o); s.tasks.push(t); return t; }),
    habit: (o) => M.mutate('إضافة عادة', (s) => { const h = Object.assign({ id: M.uid('h'), marks: {} }, o); s.habits.push(h); return h; }),
    block: (o) => M.mutate('حجز وقت', (s) => { const b = Object.assign({ id: M.uid('b'), source: 'plan' }, o); s.blocks.push(b); return b; }),
  };

  M.remove = {
    dir: (id) => M.mutate('حذف اتجاه', (s) => {
      const goals = s.goals.filter((g) => g.dirId === id).map((g) => g.id);
      s.dirs = s.dirs.filter((d) => d.id !== id);
      s.goals = s.goals.filter((g) => g.dirId !== id);
      s.milestones = s.milestones.filter((m) => !goals.includes(m.goalId));
      const prj = s.projects.filter((p) => goals.includes(p.goalId)).map((p) => p.id);
      s.projects = s.projects.filter((p) => !goals.includes(p.goalId));
      s.tasks = s.tasks.filter((t) => !goals.includes(t.goalId) && !prj.includes(t.projectId));
    }),
    goal: (id) => M.mutate('حذف هدف', (s) => {
      s.goals = s.goals.filter((g) => g.id !== id);
      s.milestones = s.milestones.filter((m) => m.goalId !== id);
      const prj = s.projects.filter((p) => p.goalId === id).map((p) => p.id);
      s.projects = s.projects.filter((p) => p.goalId !== id);
      s.tasks = s.tasks.filter((t) => t.goalId !== id && !prj.includes(t.projectId));
    }),
    project: (id) => M.mutate('حذف مشروع', (s) => {
      s.projects = s.projects.filter((p) => p.id !== id);
      const ids = s.tasks.filter((t) => t.projectId === id).map((t) => t.id);
      s.tasks = s.tasks.filter((t) => t.projectId !== id);
      s.blocks = s.blocks.filter((b) => !ids.includes(b.taskId));
    }),
    task: (id) => M.mutate('حذف مهمة', (s) => {
      const ids = [id].concat(s.tasks.filter((t) => t.parentId === id).map((t) => t.id));
      s.tasks = s.tasks.filter((t) => !ids.includes(t.id));
      s.blocks = s.blocks.filter((b) => !ids.includes(b.taskId));
    }),
    block: (id) => M.mutate('إلغاء حجز', (s) => { s.blocks = s.blocks.filter((b) => b.id !== id); }),
    habit: (id) => M.mutate('حذف عادة', (s) => { s.habits = s.habits.filter((h) => h.id !== id); }),
  };

  M.setTaskStatus = (id, status) => M.mutate(status === 'done' ? 'إكمال مهمة' : 'تغيير حالة', (s) => {
    const t = s.tasks.find((x) => x.id === id); if (!t) return;
    t.status = status; t.doneAt = status === 'done' ? new Date().toISOString() : null;
    if (status === 'done') s.blocks = s.blocks.filter((b) => b.taskId !== id);
  });

  M.postpone = (id, days) => M.mutate('تأجيل مهمة', (s) => {
    const t = s.tasks.find((x) => x.id === id); if (!t) return;
    const base = t.due && t.due > M.today() ? t.due : M.today();
    t.due = M.addDays(base, days || 1);
    t.postponed = (t.postponed || 0) + 1;
    t.lastPostponed = M.today();
    s.blocks = s.blocks.filter((b) => b.taskId !== id);
  });

  M.markSeen = () => {
    const s = M.state;
    s.profile.visits = (s.profile.visits || 0) + 1;
    s.profile.lastSeen = M.today();
    if (!s.profile.startedAt) s.profile.startedAt = M.today();
    M.save();
  };
})(window);
