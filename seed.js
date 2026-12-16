/* MASAR — seed: labelled example data (user can add and remove it in one click) */
(function (w) {
  const M = w.M;
  const T = M.today();
  const d = (n) => M.addDays(T, n);

  M.seedDemo = () => M.mutate('إضافة بيانات تجريبية', (s) => {
    const dir1 = { id: 'dir_demo1', title: 'سنة التخرج', why: 'أخلص الدراسة وأنا فاهمة اللي بعمله.', createdAt: T };
    const dir2 = { id: 'dir_demo2', title: 'أول شغل حقيقي', why: 'أبني حاجة أعرضها بثقة.', createdAt: T };
    s.dirs.push(dir1, dir2);

    const g1 = { id: 'goal_demo1', dirId: dir1.id, title: 'أخلّص مشروع التخرج بدرجة كويسة', domain: 'study', weight: 3, targetDate: d(45), status: 'active', createdAt: T };
    const g2 = { id: 'goal_demo2', dirId: dir2.id, title: 'أبني بورتفوليو يوصّلني لشغل', domain: 'work', weight: 2, targetDate: d(70), status: 'active', createdAt: T };
    const g3 = { id: 'goal_demo3', dirId: dir1.id, title: 'أنظّم نومي وطاقتي', domain: 'health', weight: 2, targetDate: d(30), status: 'active', createdAt: T };
    s.goals.push(g1, g2, g3);

    s.milestones.push(
      { id: 'ms_demo1', goalId: g1.id, title: 'الفصل الأول مكتوب', due: d(10), done: false },
      { id: 'ms_demo2', goalId: g1.id, title: 'المراجعة مع المشرف', due: d(25), done: false },
      { id: 'ms_demo3', goalId: g2.id, title: '٣ مشاريع معروضة', due: d(35), done: false },
      { id: 'ms_demo4', goalId: g3.id, title: 'نوم منتظم أسبوعين', due: d(14), done: false }
    );

    const p1 = { id: 'pr_demo1', goalId: g1.id, title: 'كتابة الفصل الأول', status: 'active', due: d(10), createdAt: T };
    const p2 = { id: 'pr_demo2', goalId: g2.id, title: 'موقع البورتفوليو', status: 'active', due: d(20), createdAt: T };
    const p3 = { id: 'pr_demo3', goalId: g3.id, title: 'روتين المسا', status: 'active', due: '', createdAt: T };
    s.projects.push(p1, p2, p3);

    s.tasks.push(
      { id: 't_demo1', projectId: p1.id, goalId: g1.id, milestoneId: 'ms_demo1', title: 'أكتب مقدمة الفصل الأول', estimate: 90, due: d(2), status: 'todo', priority: 3, dependsOn: [], postponed: 0, domain: 'study', createdAt: T },
      { id: 't_demo2', projectId: p1.id, goalId: g1.id, milestoneId: 'ms_demo1', title: 'أجمّع المصادر والمراجع', estimate: 60, due: d(4), status: 'todo', priority: 2, dependsOn: [], postponed: 1, domain: 'study', createdAt: T },
      { id: 't_demo3', projectId: p1.id, goalId: g1.id, title: 'أرتّب بيانات الاستبيان', estimate: 120, due: d(-1), status: 'todo', priority: 2, dependsOn: [], postponed: 3, domain: 'study', createdAt: T },
      { id: 't_demo4', projectId: p2.id, goalId: g2.id, title: 'أكتب وصف المشروع الأول', estimate: 45, due: d(6), status: 'todo', priority: 2, dependsOn: ['t_demo5'], postponed: 0, domain: 'work', createdAt: T },
      { id: 't_demo5', projectId: p2.id, goalId: g2.id, title: 'أصوّر شاشات المشروع', estimate: 40, due: d(3), status: 'todo', priority: 1, dependsOn: [], postponed: 0, domain: 'work', createdAt: T },
      { id: 't_demo6', projectId: p3.id, goalId: g3.id, title: 'أقفل الموبايل قبل ١١', estimate: 15, due: T, status: 'todo', priority: 2, dependsOn: [], postponed: 0, domain: 'health', createdAt: T },
      { id: 't_demo7', projectId: p1.id, goalId: g1.id, title: 'أراجع خطة البحث', estimate: 30, due: d(-3), status: 'done', priority: 2, dependsOn: [], postponed: 0, domain: 'study', createdAt: T, doneAt: d(-3) + 'T18:00:00Z' }
    );

    s.profile.windows = [
      { day: 1, start: '10:00', end: '13:00' }, { day: 1, start: '17:00', end: '20:00' },
      { day: 2, start: '10:00', end: '13:00' }, { day: 3, start: '17:00', end: '20:00' },
      { day: 4, start: '10:00', end: '12:00' }, { day: 0, start: '18:00', end: '21:00' },
    ];
    s.profile.commitments = [
      { id: 'c_demo1', title: 'محاضرات', days: [1, 2, 3], start: '09:00', end: '11:00' },
      { id: 'c_demo2', title: 'شغل جزء من الوقت', days: [4, 0], start: '14:00', end: '18:00' },
    ];
    if (!s.profile.domains.length) s.profile.domains = ['study', 'work', 'health'];

    const wd = M.weekday(T);
    const win = s.profile.windows.find((x) => x.day === wd);
    if (win) {
      let cursor = M.toMin(win.start);
      [['t_demo1', 90], ['t_demo2', 60], ['t_demo6', 15]].forEach(([tid, dur]) => {
        const fixed = s.profile.commitments.filter((c) => c.days.includes(wd)).map((c) => [M.toMin(c.start), M.toMin(c.end)]);
        fixed.forEach(([a, b]) => { if (cursor < b && cursor + dur > a) cursor = b; });
        s.blocks.push({ id: M.uid('b'), taskId: tid, date: T, start: M.toHHMM(cursor), dur, source: 'plan' });
        cursor += dur;
      });
    }
    s.sessions.push(
      { id: M.uid('s'), taskId: 't_demo7', started: d(-3) + 'T17:00:00Z', planned: 30, actual: 48, completed: true, note: '' },
      { id: M.uid('s'), taskId: 't_demo2', started: d(-5) + 'T18:00:00Z', planned: 60, actual: 95, completed: false, note: '' }
    );
    s.habits.push({ id: 'h_demo1', title: 'نوم قبل ١١', marks: {} }, { id: 'h_demo2', title: 'مشي ٢٠ دقيقة', marks: {} });
    s.observations.push({ id: M.uid('o'), text: 'جلساتك بتحتاج وقت أطول من تقديرك بحوالي ٥٠٪ في المتوسط.', kind: 'estimate', at: T, accepted: false });
  });

  M.clearDemo = () => M.mutate('حذف البيانات التجريبية', (s) => {
    const ids = new Set(['dir_demo1', 'dir_demo2', 'goal_demo1', 'goal_demo2', 'goal_demo3']);
    s.dirs = s.dirs.filter((x) => !ids.has(x.id));
    s.goals = s.goals.filter((x) => !ids.has(x.id));
    s.milestones = s.milestones.filter((x) => !ids.has(x.goalId));
    s.projects = s.projects.filter((x) => !ids.has(x.goalId));
    s.tasks = s.tasks.filter((x) => !ids.has(x.goalId));
    s.blocks = s.blocks.filter((b) => s.tasks.some((t) => t.id === b.taskId));
    s.habits = s.habits.filter((h) => !h.id.startsWith('h_demo'));
    s.observations = s.observations.filter((o) => !(o.text || '').includes('بحوالي'));
    s.profile.windows = s.profile.windows.filter((x) => !['10:00', '17:00'].includes(x.start));
    s.profile.commitments = s.profile.commitments.filter((c) => !c.id.startsWith('c_demo'));
  });

  M.hasDemo = () => M.state.dirs.some((d) => d.id === 'dir_demo1');
})(window);
