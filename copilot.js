/* MASAR — copilot panel: three structured modes that build real proposals */
(function (w) {
  const M = w.M;
  const root = () => M.$('#copilot-root');

  M.copilot = {
    mode: 'plan',
    ctx: 'space',
    open(mode) {
      if (!M.state.profile.prefs.copilot) { M.toast('المساعد مقفول من الإعدادات'); return; }
      this.mode = mode || this.mode;
      const r = root();
      r.hidden = false;
      r.classList.add('open');
      r.innerHTML = `
        <div class="copilot-scrim" data-act="close-copilot"></div>
        <section class="copilot" role="dialog" aria-modal="false" aria-label="مساعد مسار">
          <div class="copilot-head">
            <div class="copilot-title"><span class="dot-brass"></span> مساعد مسار <span class="tiny muted" style="font-family:var(--font-body);font-weight:400">· السياق: ${M.routeName ? M.routeName() : 'مساحتي'}</span></div>
            <button class="icon-btn" data-act="close-copilot" aria-label="إغلاق">${M.icon.x}</button>
          </div>
          <div style="padding:12px 18px 0">
            <div class="mode-tabs" role="tablist">
              ${[['plan', 'تخطيط', 'PLAN'], ['think', 'تفكير', 'THINK'], ['execute', 'تنفيذ', 'EXECUTE']].map(([k, ar, en]) => `<button class="mode-tab" role="tab" data-act="copilot-mode" data-v="${k}" aria-selected="${this.mode === k}">${ar}<small>${en}</small></button>`).join('')}
            </div>
          </div>
          <div class="copilot-body" id="copilot-body"></div>
          <div class="copilot-foot">
            <span class="tiny muted">بيشتغل من بياناتك المخزّنة · مفيش شات حر</span>
            <button class="mini-btn" data-act="go-intel-profile">ملف التنظيم</button>
          </div>
        </section>`;
      this.render();
    },
    close() { const r = root(); r.classList.remove('open'); r.hidden = true; r.innerHTML = ''; },
    isOpen() { const r = root(); return r && !r.hidden; },

    render() {
      const body = M.$('#copilot-body'); if (!body) return;
      body.innerHTML = this.mode === 'plan' ? this.planUI() : this.mode === 'think' ? this.thinkUI() : this.executeUI();
    },

    /* ---------- PLAN ---------- */
    planUI() {
      const goals = M.q.activeGoals();
      const saved = M.copilotPlan || { minutes: 120, date: M.today(), goalId: '' };
      const p = M.planProposal(saved);
      return `
        <div class="notice calm">${M.icon.calendar}<span>قولي عندك كام دقيقة، وأنا أرتّب المهام حسب الأولوية وأعرض الجدول قبل ما يتطبق.</span></div>
        <div class="row" style="gap:8px">
          <div class="field grow">
            <label for="cp-min">وقت متاح (دقيقة)</label>
            <input class="input" id="cp-min" type="number" min="15" step="15" value="${saved.minutes}" data-act="plan-minutes">
          </div>
          <div class="field grow">
            <label for="cp-date">اليوم</label>
            <input class="input" id="cp-date" type="date" value="${saved.date}" data-act="plan-date">
          </div>
        </div>
        <div class="field">
          <label for="cp-goal">تركيز على هدف (اختياري)</label>
          <select class="select" id="cp-goal" data-act="plan-goal">
            <option value="">كل الأهداف</option>
            ${goals.map((g) => `<option value="${g.id}" ${saved.goalId === g.id ? 'selected' : ''}>${M.esc(g.title)}</option>`).join('')}
          </select>
        </div>

        <div class="proposal">
          <div class="proposal-head"><span class="dot-brass" style="margin-top:7px"></span><div><div class="proposal-title">جدول مقترح · ${M.dur(p.used)}</div><div class="tiny muted">${M.fmtDate(p.day, { weekday: true })} · من ${M.dur(p.budget)} طلبتيها</div></div></div>
          <div class="proposal-body">
            ${p.items.length ? `<div class="stack s">${p.items.map((it) => `<div class="row" style="justify-content:space-between;align-items:flex-start;padding-bottom:8px;border-bottom:1px dashed var(--line-soft)">
              <span class="small" style="flex:1"><b>${it.start ? it.start + ' · ' : ''}</b>${M.esc(it.task.title)}<br><span class="tiny muted">${M.dur(it.mins)} · ${it.task.due ? M.relDate(it.task.due) : 'من غير موعد'}</span></span>
              <span class="chip">${it.score.total} نقطة</span>
            </div>`).join('')}</div>` : `<p class="small muted">مفيش مهام تناسب الوقت ده. جرّبي وقت أطول أو شيلي فلتر الهدف.</p>`}
            <div>
              <div class="label" style="margin-bottom:6px">البيانات المستخدمة</div>
              <ul class="factlist">
                <li>${p.ranked.length} مهمة مفتوحة، مرتبة بمحرك الأولوية (الهدف، الموعد، التأجيل، الاعتماديات، أولويتك).</li>
                <li>${p.cap.known ? `وقتك المتاح ${M.dur(p.cap.free)} من نوافذ التركيز والالتزامات.` : 'مفيش نوافذ وقت مسجّلة، فالجدول من غير ساعات.'}</li>
              </ul>
            </div>
            <div>
              <div class="label" style="margin-bottom:6px">الافتراضات</div>
              <ul class="factlist assume">${p.assumptions.map((a) => `<li>${M.esc(a)}</li>`).join('')}</ul>
            </div>
            <div>
              <div class="label" style="margin-bottom:6px">هيتغير إيه لو وافقت</div>
              <ul class="factlist change">
                <li>${p.items.length} حجز وقت في تقويم مسار ${p.cap.known ? `يوم ${M.fmtDate(p.day)}` : ''}.</li>
                <li>المهام دي هتتحول لحالة «شغّالة».</li>
                <li>تقدر تتراجعي بزرار واحد بعد التطبيق.</li>
              </ul>
            </div>
          </div>
          <div class="proposal-foot">
            <button class="btn small" data-act="apply-plan" ${p.items.length ? '' : 'disabled'}>طبّق الخطة</button>
            <button class="btn ghost small" data-act="copilot-mode" data-v="plan">عدّل الوقت</button>
            <button class="btn quiet small" data-act="close-copilot">إلغاء</button>
          </div>
        </div>`;
    },

    /* ---------- THINK ---------- */
    thinkUI() {
      const sel = M.copilotThink || 'progress';
      const t = M.think(sel, {});
      const tasks = M.q.openTasks().slice(0, 12);
      return `
        <div class="notice calm">${M.icon.scale}<span>اختاري السؤال، وأنا أعرض الحقائق من بياناتك، والافتراضات، والاختيارات — من غير ما أقرر بدالك.</span></div>
        <div class="mode-list">
          ${[['progress', 'ليه التقدّم واقف؟'], ['compare-goals', 'أنهي هدف يستحق تركيزي؟']].map(([k, l]) => `<button class="mode-btn" data-act="think-kind" data-v="${k}" style="${sel === k ? 'border-color:var(--pine);background:var(--pine-soft)' : ''}"><span class="mi">${M.icon.eye}</span><span><span class="mt">${l}</span></span></button>`).join('')}
          <div class="field">
            <label for="cp-task">تأجيل مهمة معيّنة؟</label>
            <select class="select" id="cp-task" data-act="think-task">
              <option value="">اختاري مهمة</option>
              ${tasks.map((x) => `<option value="${x.id}">${M.esc(x.title)}</option>`).join('')}
            </select>
          </div>
        </div>
        ${t ? `<div class="proposal">
          <div class="proposal-head"><span class="dot-brass" style="margin-top:7px"></span><div class="proposal-title">${M.esc(t.title)}</div></div>
          <div class="proposal-body">
            <div><div class="label" style="margin-bottom:6px">حقائق من بياناتك</div><ul class="factlist">${t.facts.map((f) => `<li>${M.esc(f)}</li>`).join('')}</ul></div>
            <div><div class="label" style="margin-bottom:6px">افتراضات (مش حقائق)</div><ul class="factlist assume">${t.assumptions.map((a) => `<li>${M.esc(a)}</li>`).join('')}</ul></div>
            <div><div class="label" style="margin-bottom:6px">اختيارات</div>
              <div class="stack s">${t.options.map((o) => `<div class="option-card">
                <div class="ot">${M.esc(o.title)}</div>
                <p class="small" style="margin-top:4px;color:var(--ink-2)">${M.esc(o.body)}</p>
                <div style="margin-top:8px"><button class="mini-btn" data-act="${o.act}" ${o.taskId ? `data-id="${o.taskId}"` : ''} ${o.goalId ? `data-goal="${o.goalId}"` : ''} ${o.days ? `data-days="${o.days}"` : ''}>امشي في الاتجاه ده</button></div>
              </div>`).join('')}</div>
            </div>
          </div>
          <div class="proposal-foot"><span class="tiny muted">مسار مش بيتنبأ بالمستقبل؛ الأرقام هنا حساب من بياناتك.</span></div>
        </div>` : ''}`;
    },

    /* ---------- EXECUTE ---------- */
    executeUI() {
      const tasks = M.q.openTasks().slice(0, 12);
      const sel = M.copilotTask || '';
      const task = sel ? M.q.task(sel) : null;
      const dec = task ? M.decompose(task) : null;
      return `
        <div class="notice calm">${M.icon.play}<span>حوّل النية لفعل: قسّم مهمة، ابدأ جلسة، أو حوّل خطة لمهام — وكل تغيير بيتعرض قبل التطبيق.</span></div>
        <div class="field">
          <label for="cp-exec-task">اختاري مهمة</label>
          <select class="select" id="cp-exec-task" data-act="exec-task">
            <option value="">اختاري مهمة</option>
            ${tasks.map((x) => `<option value="${x.id}" ${sel === x.id ? 'selected' : ''}>${M.esc(x.title)}</option>`).join('')}
          </select>
        </div>
        ${task ? `<div class="proposal">
          <div class="proposal-head"><span class="dot-brass" style="margin-top:7px"></span><div><div class="proposal-title">تقسيم «${M.esc(task.title)}»</div><div class="tiny muted">${M.dur(task.estimate)} تقديري · ${dec.total} د مجموع الخطوات</div></div></div>
          <div class="proposal-body">
            <div class="stack s">${dec.parts.map((p) => `<div class="row" style="justify-content:space-between;padding-bottom:7px;border-bottom:1px dashed var(--line-soft)">
              <span class="small" style="flex:1">${M.esc(p.title)}</span><span class="chip">${M.dur(p.estimate)}</span>
            </div>`).join('')}</div>
            <div><div class="label" style="margin-bottom:6px">الافتراضات</div><ul class="factlist assume">
              <li>التقسيم ده عام (توضيح، تجهيز، نسخة أولى، مراجعة) ومبني على عنوان المهمة ومدتها.</li>
              <li>لو الخطوات مش مناسبة، عدّليها بعد الإنشاء — كل خطوة مهمة قابلة للتعديل.</li>
            </ul></div>
            <div><div class="label" style="margin-bottom:6px">هيتغير إيه لو وافقت</div><ul class="factlist change">
              <li>${dec.parts.length} مهام فرعية جديدة تحت «${M.esc(task.title)}».</li>
              <li>المهمة الأصلية تفضل زي ما هي؛ الخطوات تظهر تحتها.</li>
            </ul></div>
          </div>
          <div class="proposal-foot">
            <button class="btn small" data-act="apply-decompose" data-id="${task.id}">أنشئ الخطوات</button>
            <button class="btn ghost small" data-act="start-focus" data-id="${task.id}">${M.icon.play} ابدأ جلسة</button>
            <button class="btn quiet small" data-act="close-copilot">إلغاء</button>
          </div>
        </div>` : `<div class="empty"><h3>اختاري مهمة</h3><p>هقسمها لخطوات صغيرة بمدد تقديرية، أو أبدأ جلسة تركيز عليها.</p></div>`}`;
    },
  };

  /* ---------- apply actions ---------- */
  M.applyPlan = () => {
    const saved = M.copilotPlan || { minutes: 120, date: M.today(), goalId: '' };
    const p = M.planProposal(saved);
    if (!p.items.length) return;
    M.mutate('تطبيق خطة من المساعد', (s) => {
      p.items.forEach((it) => {
        if (it.start) s.blocks.push({ id: M.uid('b'), taskId: it.task.id, date: p.day, start: it.start, dur: it.mins, source: 'plan' });
        const t = s.tasks.find((x) => x.id === it.task.id);
        if (t && t.status === 'todo') t.status = 'doing';
      });
    });
    M.copilot.close();
    M.toast(`اتحجز ${p.items.length} مهام في وقتي`, { label: 'تراجع', run: () => M.undo() });
  };

  M.applyDecompose = (taskId) => {
    const task = M.q.task(taskId); if (!task) return;
    const dec = M.decompose(task);
    M.mutate('تقسيم مهمة لخطوات', (s) => {
      dec.parts.forEach((p) => {
        s.tasks.push({
          id: M.uid('t'), parentId: task.id, projectId: task.projectId || null, goalId: task.goalId || null,
          milestoneId: task.milestoneId || null, title: p.title, estimate: p.estimate,
          due: task.due || '', status: 'todo', priority: task.priority || 2, dependsOn: [],
          postponed: 0, domain: task.domain || 'other', kind: 'action', createdAt: M.today(),
        });
      });
    });
    M.copilot.close();
    M.toast(`اتعملت ${dec.parts.length} خطوات`, { label: 'تراجع', run: () => M.undo() });
  };
})(window);
