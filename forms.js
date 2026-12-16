/* MASAR — forms part 1: capture and edit surfaces */
(function (w) {
  const M = w.M;

  const opt = (v, l, cur) => `<option value="${M.esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${M.esc(l)}</option>`;
  const goalOpts = (cur) => `<option value="">من غير هدف</option>` + M.state.goals.map((g) => opt(g.id, g.title, cur)).join('');
  const projOpts = (cur) => `<option value="">من غير مشروع</option>` + M.state.projects.map((p) => opt(p.id, p.title, cur)).join('');
  const domOpts = (cur) => M.q.domains().map((d) => opt(d, M.domainAr(d), cur)).join('');

  M.forms = {};

  M.forms.task = (o) => {
    o = o || {};
    const t = o.id ? M.q.task(o.id) : null;
    const val = {
      title: t ? t.title : '', estimate: t ? t.estimate : 45, due: t ? t.due || '' : (o.date || ''),
      priority: t ? t.priority : 2, goalId: t ? t.goalId || '' : (o.goal || ''),
      projectId: t ? t.projectId || '' : (o.project || ''),
      domain: t ? t.domain || 'other' : 'other', dep: t && t.dependsOn && t.dependsOn[0] ? t.dependsOn[0] : '',
    };
    const others = M.state.tasks.filter((x) => !t || x.id !== t.id);
    M.sheet({
      title: t ? 'تعديل مهمة' : 'مهمة جديدة',
      sub: t ? 'أي تغيير هنا بيأثر على ترتيب الأولويات.' : 'المهمة أصغر وحدة تنفيذ. اربطيها بهدف عشان تعرفي ليه.',
      body: `<div class="stack">
        <div class="field"><label for="f-title">عنوان المهمة</label><input class="input" id="f-title" value="${M.esc(val.title)}" placeholder="مثال: أكتب مقدمة الفصل الأول"></div>
        <div class="row" style="gap:10px">
          <div class="field grow"><label for="f-est">المدة التقديرية (دقيقة)</label><input class="input" id="f-est" type="number" min="5" step="5" value="${val.estimate}"></div>
          <div class="field grow"><label for="f-due">الموعد النهائي</label><input class="input" id="f-due" type="date" value="${val.due}"></div>
        </div>
        <div class="row" style="gap:10px">
          <div class="field grow"><label for="f-prio">الأولوية عندك</label><select class="select" id="f-prio">${opt(1, 'منخفضة', val.priority)}${opt(2, 'متوسطة', val.priority)}${opt(3, 'عالية', val.priority)}</select></div>
          <div class="field grow"><label for="f-dom">المجال</label><select class="select" id="f-dom">${domOpts(val.domain)}</select></div>
        </div>
        <div class="field"><label for="f-goal">الهدف</label><select class="select" id="f-goal">${goalOpts(val.goalId)}</select></div>
        <div class="field"><label for="f-proj">المشروع</label><select class="select" id="f-proj">${projOpts(val.projectId)}</select></div>
        <div class="field"><label for="f-dep">مستنية مهمة تانية؟ (اعتمادية)</label>
          <select class="select" id="f-dep"><option value="">مفيش</option>${others.map((x) => opt(x.id, x.title, val.dep)).join('')}</select>
        </div>
        <div class="notice">${M.icon.eye}<span>المدة اللي بتكتبيها هنا هي تقدير، مش قياس. مسار بيقارنها بالوقت الفعلي في جلسات التركيز.</span></div>
      </div>`,
      foot: `<button class="btn" id="f-save">${t ? 'احفظ التعديل' : 'أضيفي المهمة'}</button>
        ${t ? '<button class="btn danger" id="f-del">حذف</button>' : ''}
        <button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#f-save').onclick = () => {
          const title = M.$('#f-title').value.trim();
          if (!title) { M.$('#f-title').focus(); M.toast('اكتبي عنوان المهمة'); return; }
          const data = {
            title, estimate: Math.max(5, Number(M.$('#f-est').value) || 45), due: M.$('#f-due').value,
            priority: Number(M.$('#f-prio').value), domain: M.$('#f-dom').value,
            goalId: M.$('#f-goal').value || null, projectId: M.$('#f-proj').value || null,
            dependsOn: M.$('#f-dep').value ? [M.$('#f-dep').value] : [],
          };
          M.closeSheet();
          if (t) M.mutate('تعديل مهمة', (s) => { Object.assign(s.tasks.find((x) => x.id === t.id), data); });
          else M.add.task(Object.assign({ status: 'todo', postponed: 0, kind: 'task' }, data));
          M.toast(t ? 'اتحفظت التعديلات' : 'اتضافت المهمة');
        };
        const del = M.$('#f-del');
        if (del) del.onclick = () => {
          M.confirm({ title: 'حذف المهمة؟', body: `«${t.title}» هتتشال مع أي خطوات تحتها.`, danger: true, yes: 'احذف' }).then((ok) => {
            if (!ok) return;
            M.closeSheet(); M.remove.task(t.id); M.toast('اتحذفت المهمة', { label: 'تراجع', run: () => M.undo() });
          });
        };
      },
    });
  };

  M.forms.goal = (o) => {
    o = o || {};
    const g = o.id ? M.q.goal(o.id) : null;
    const dirs = M.state.dirs;
    if (!dirs.length) { M.toast('ضيفي اتجاه الأول'); return; }
    M.sheet({
      title: g ? 'تعديل هدف' : 'هدف جديد',
      sub: 'الهدف لازم يكون له اتجاه، وتاريخ مستهدف، ومجال — عشان مسار يحسبه.',
      body: `<div class="stack">
        <div class="field"><label for="g-title">الهدف</label><input class="input" id="g-title" value="${g ? M.esc(g.title) : ''}" placeholder="مثال: أخلّص مشروع التخرج بدرجة كويسة"></div>
        <div class="field"><label for="g-dir">الاتجاه</label><select class="select" id="g-dir">${dirs.map((d) => opt(d.id, d.title, g ? g.dirId : (o.dir || dirs[0].id))).join('')}</select></div>
        <div class="row" style="gap:10px">
          <div class="field grow"><label for="g-dom">المجال</label><select class="select" id="g-dom">${domOpts(g ? g.domain : 'other')}</select></div>
          <div class="field grow"><label for="g-weight">الأهمية</label><select class="select" id="g-weight">${opt(1, 'منخفضة', g ? g.weight : 2)}${opt(2, 'متوسطة', g ? g.weight : 2)}${opt(3, 'عالية', g ? g.weight : 2)}</select></div>
        </div>
        <div class="field"><label for="g-date">تاريخ مستهدف</label><input class="input" id="g-date" type="date" value="${g ? g.targetDate || '' : ''}"></div>
        ${g ? `<div class="field"><label for="g-status">الحالة</label><select class="select" id="g-status">${opt('active', 'نشط', g.status)}${opt('paused', 'موقوف', g.status)}${opt('done', 'خلص', g.status)}${opt('archived', 'مؤرشف', g.status)}</select></div>` : ''}
      </div>`,
      foot: `<button class="btn" id="g-save">${g ? 'احفظ' : 'أضيفي الهدف'}</button>${g ? '<button class="btn danger" id="g-del">حذف</button>' : ''}<button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#g-save').onclick = () => {
          const title = M.$('#g-title').value.trim();
          if (!title) { M.toast('اكتبي عنوان الهدف'); return; }
          const data = { title, dirId: M.$('#g-dir').value, domain: M.$('#g-dom').value, weight: Number(M.$('#g-weight').value), targetDate: M.$('#g-date').value };
          if (g) data.status = M.$('#g-status').value;
          M.closeSheet();
          if (g) M.mutate('تعديل هدف', (s) => Object.assign(s.goals.find((x) => x.id === g.id), data));
          else M.add.goal(data);
          M.toast(g ? 'اتحفظ الهدف' : 'اتضاف الهدف');
        };
        const del = M.$('#g-del');
        if (del) del.onclick = () => M.confirm({ title: 'حذف الهدف؟', body: 'هيتشال معاه مراحله ومشاريعه ومهامه.', danger: true, yes: 'احذف' }).then((ok) => {
          if (!ok) return; M.closeSheet(); M.remove.goal(g.id); M.toast('اتحذف الهدف', { label: 'تراجع', run: () => M.undo() });
        });
      },
    });
  };

  M.forms.dir = (o) => {
    o = o || {};
    const d = o.id ? M.q.dir(o.id) : null;
    M.sheet({
      title: d ? 'تعديل اتجاه' : 'اتجاه جديد',
      sub: 'الاتجاه هو المساحة الكبيرة في حياتك: دراسة، شغل، صحة، حياة شخصية.',
      body: `<div class="stack">
        <div class="field"><label for="d-title">اسم الاتجاه</label><input class="input" id="d-title" value="${d ? M.esc(d.title) : ''}" placeholder="مثال: سنة التخرج"></div>
        <div class="field"><label for="d-why">ليه الاتجاه ده مهم؟ (اختياري)</label><textarea class="textarea" id="d-why">${d ? M.esc(d.why || '') : ''}</textarea></div>
      </div>`,
      foot: `<button class="btn" id="d-save">${d ? 'احفظ' : 'أضيفي'}</button>${d ? '<button class="btn danger" id="d-del">حذف</button>' : ''}<button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#d-save').onclick = () => {
          const title = M.$('#d-title').value.trim(); if (!title) { M.toast('اكتبي اسم الاتجاه'); return; }
          const why = M.$('#d-why').value.trim();
          M.closeSheet();
          if (d) M.mutate('تعديل اتجاه', (s) => Object.assign(s.dirs.find((x) => x.id === d.id), { title, why }));
          else M.add.dir({ title, why });
          M.toast('اتحفظ');
        };
        const del = M.$('#d-del');
        if (del) del.onclick = () => M.confirm({ title: 'حذف الاتجاه؟', body: 'هيتشال معاه كل أهدافه ومشاريعه ومهامه.', danger: true, yes: 'احذف' }).then((ok) => {
          if (!ok) return; M.closeSheet(); M.remove.dir(d.id); M.toast('اتحذف', { label: 'تراجع', run: () => M.undo() });
        });
      },
    });
  };

  M.forms.milestone = (goalId) => {
    M.sheet({
      title: 'مرحلة جديدة',
      sub: 'المرحلة علامة واضحة إن الهدف بيتقدّم.',
      body: `<div class="stack">
        <div class="field"><label for="m-title">المرحلة</label><input class="input" id="m-title" placeholder="مثال: الفصل الأول مكتوب"></div>
        <div class="field"><label for="m-due">تاريخ مستهدف</label><input class="input" id="m-due" type="date"></div>
      </div>`,
      foot: `<button class="btn" id="m-save">أضيفي</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#m-save').onclick = () => {
          const title = M.$('#m-title').value.trim(); if (!title) { M.toast('اكتبي اسم المرحلة'); return; }
          M.closeSheet(); M.add.milestone({ goalId, title, due: M.$('#m-due').value });
          M.toast('اتضافت المرحلة');
        };
      },
    });
  };

  M.forms.project = (goalId) => {
    M.sheet({
      title: 'مشروع جديد',
      sub: 'المشروع هو الوعاء اللي فيه المهام. اربطه بهدف عشان يظهر في تقدّمك.',
      body: `<div class="stack">
        <div class="field"><label for="p-title">اسم المشروع</label><input class="input" id="p-title" placeholder="مثال: كتابة الفصل الأول"></div>
        <div class="field"><label for="p-goal">الهدف</label><select class="select" id="p-goal">${goalOpts(goalId)}</select></div>
        <div class="field"><label for="p-due">موعد نهائي (اختياري)</label><input class="input" id="p-due" type="date"></div>
      </div>`,
      foot: `<button class="btn" id="p-save">أضيفي</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#p-save').onclick = () => {
          const title = M.$('#p-title').value.trim(); if (!title) { M.toast('اكتبي اسم المشروع'); return; }
          M.closeSheet(); M.add.project({ title, goalId: M.$('#p-goal').value || null, due: M.$('#p-due').value });
          M.toast('اتضاف المشروع');
        };
      },
    });
  };

  M.forms.block = (date) => {
    const open = M.q.openTasks();
    M.sheet({
      title: 'حجز وقت',
      sub: 'الحجز بيقلل الوقت الفاضي، وبيظهر في تقويم مسار.',
      body: `<div class="stack">
        <div class="field"><label for="b-task">المهمة</label><select class="select" id="b-task">${open.map((t) => opt(t.id, `${t.title} (${M.dur(t.estimate)})`, '')).join('')}</select></div>
        <div class="row" style="gap:10px">
          <div class="field grow"><label for="b-date">اليوم</label><input class="input" id="b-date" type="date" value="${date || M.today()}"></div>
          <div class="field grow"><label for="b-start">من</label><input class="input" id="b-start" type="time" value="18:00"></div>
          <div class="field grow"><label for="b-dur">المدة (دقيقة)</label><input class="input" id="b-dur" type="number" min="10" step="5" value="45"></div>
        </div>
        <div class="notice">${M.icon.alert}<span>لو الحجز فوق التزام ثابت أو حجز تاني، مسار هيعرضه كتعارض في وقتي.</span></div>
      </div>`,
      foot: `<button class="btn" id="b-save">احجز</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#b-save').onclick = () => {
          const taskId = M.$('#b-task').value; if (!taskId) { M.toast('مفيش مهام تحجز لها'); return; }
          const dur = Math.max(10, Number(M.$('#b-dur').value) || 45);
          const start = M.$('#b-start').value, dt = M.$('#b-date').value;
          M.closeSheet();
          M.add.block({ taskId, date: dt, start, dur });
          const cap = M.capacity(dt);
          M.toast(cap.conflicts.length ? 'اتحجز، بس فيه تعارض في الوقت ده — شوفيه في وقتي' : 'اتحجز الوقت');
        };
      },
    });
  };

  M.forms.window = () => {
    const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    M.sheet({
      title: 'نافذة وقت تركيز',
      sub: 'الوقت اللي بتقدري تشتغلي فيه فعلًا. كل حساب الحمل مبني عليها.',
      body: `<div class="stack">
        <div class="field"><label for="w-day">اليوم</label><select class="select" id="w-day">${DAYS.map((n, i) => opt(i, n, M.weekday(M.today()))).join('')}</select></div>
        <div class="row" style="gap:10px">
          <div class="field grow"><label for="w-start">من</label><input class="input" id="w-start" type="time" value="18:00"></div>
          <div class="field grow"><label for="w-end">لـ</label><input class="input" id="w-end" type="time" value="21:00"></div>
        </div>
      </div>`,
      foot: `<button class="btn" id="w-save">أضيفي النافذة</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#w-save').onclick = () => {
          const start = M.$('#w-start').value, end = M.$('#w-end').value;
          if (M.toMin(end) <= M.toMin(start)) { M.toast('وقت النهاية لازم يكون بعد البداية'); return; }
          M.closeSheet();
          M.mutate('إضافة نافذة وقت', (s) => { s.profile.windows.push({ day: Number(M.$('#w-day').value || 0), start, end }); });
          M.toast('اتضافت النافذة');
        };
      },
    });
  };

  M.forms.commitment = () => {
    const DAYS = ['حد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
    let picked = [];
    M.sheet({
      title: 'التزام ثابت',
      sub: 'محاضرات، شغل، مواعيد متكررة. بيتخصم من وقتك المتاح.',
      body: `<div class="stack">
        <div class="field"><label for="c-title">الاسم</label><input class="input" id="c-title" placeholder="مثال: محاضرات"></div>
        <div class="row" style="gap:10px">
          <div class="field grow"><label for="c-start">من</label><input class="input" id="c-start" type="time" value="09:00"></div>
          <div class="field grow"><label for="c-end">لـ</label><input class="input" id="c-end" type="time" value="11:00"></div>
        </div>
        <div class="field"><span class="field-label">الأيام</span>
          <div class="row wrap" id="c-days" style="gap:5px">${DAYS.map((n, i) => `<button class="chip" data-day="${i}" aria-pressed="false">${n}</button>`).join('')}</div>
        </div>
      </div>`,
      foot: `<button class="btn" id="c-save">أضيفي</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: (root) => {
        root.querySelectorAll('#c-days .chip').forEach((b) => {
          b.onclick = () => {
            const d = Number(b.dataset.day);
            picked = picked.includes(d) ? picked.filter((x) => x !== d) : picked.concat(d);
            b.setAttribute('aria-pressed', String(picked.includes(d)));
          };
        });
        M.$('#c-save').onclick = () => {
          const title = M.$('#c-title').value.trim(); if (!title) { M.toast('اكتبي اسم الالتزام'); return; }
          if (!picked.length) { M.toast('اختاري يوم واحد على الأقل'); return; }
          M.closeSheet();
          M.mutate('إضافة التزام ثابت', (s) => { s.profile.commitments.push({ id: M.uid('c'), title, days: picked.slice().sort(), start: M.$('#c-start').value, end: M.$('#c-end').value }); });
          M.toast('اتضاف الالتزام');
        };
      },
    });
  };

  M.forms.taskDetail = (id) => {
    const t = M.q.task(id); if (!t) return;
    const g = t.goalId ? M.q.goal(t.goalId) : null;
    const sc = M.scoreTask(t);
    const subs = M.q.subtasks(id);
    const sessions = M.state.sessions.filter((x) => x.taskId === id);
    M.sheet({
      wide: true,
      title: t.title,
      sub: `${g ? g.title : 'من غير هدف'} · ${M.dur(t.estimate)} · ${t.due ? M.fmtDate(t.due) : 'من غير موعد'}${t.postponed ? ` · اتأجلت ${M.times(t.postponed)}` : ''}`,
      body: `<div class="stack">
        <div>
          <div class="label" style="margin-bottom:6px">ليه في الترتيب ده؟</div>
          <ul class="factlist">${sc.factors.filter((f) => f.pts !== 0).sort((a, b) => b.pts - a.pts).map((f) => `<li><b>${M.esc(f.label)} (${f.pts > 0 ? '+' : ''}${f.pts}):</b> ${M.esc(f.why)}</li>`).join('')}</ul>
        </div>
        ${subs.length ? `<div><div class="label" style="margin-bottom:6px">خطوات</div>
          <div class="stack s">${subs.map((x) => `<div class="row" style="justify-content:space-between">
            <span class="small">${M.esc(x.title)}</span><span class="row" style="gap:6px"><span class="chip">${M.dur(x.estimate)}</span>
            <button class="mini-btn" data-act="toggle-task" data-id="${x.id}">${x.status === 'done' ? 'رجّعها' : 'خلصت'}</button></span>
          </div>`).join('')}</div></div>` : ''}
        ${sessions.length ? `<div><div class="label" style="margin-bottom:6px">جلسات على المهمة</div>
          <ul class="factlist">${sessions.map((x) => `<li>${M.dur(x.actual)} فعلي من ${M.dur(x.planned)} مخطط${x.completed ? ' · مكتملة' : ''}</li>`).join('')}</ul></div>` : ''}
        <div class="row wrap" style="gap:6px">
          <button class="btn small" data-act="start-focus" data-id="${t.id}">${M.icon.play} ابدأ جلسة</button>
          <button class="btn ghost small" data-act="book-task" data-id="${t.id}">احجز وقت</button>
          <button class="btn ghost small" data-act="postpone-task" data-id="${t.id}">تأجيل</button>
          <button class="btn ghost small" data-act="edit-task" data-id="${t.id}">تعديل</button>
        </div>
      </div>`,
      foot: `<button class="btn ${t.status === 'done' ? 'ghost' : ''}" data-act="toggle-task" data-id="${t.id}">${t.status === 'done' ? 'رجّعها مفتوحة' : 'علّمها خلصت'}</button>
        <button class="btn quiet" data-act="close-sheet">إغلاق</button>`,
    });
  };

  M.forms.observation = (id) => {
    const o = M.state.observations.find((x) => x.id === id); if (!o) return;
    M.sheet({
      title: 'تعديل ملاحظة',
      sub: 'الملاحظات اقتراحات قابلة للتعديل، مش أحكام.',
      body: `<div class="field"><label for="o-text">الملاحظة</label><textarea class="textarea" id="o-text">${M.esc(o.text)}</textarea></div>`,
      foot: `<button class="btn" id="o-save">احفظ</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#o-save').onclick = () => {
          const text = M.$('#o-text').value.trim(); if (!text) return;
          M.closeSheet();
          M.mutate('تعديل ملاحظة', (s) => { const x = s.observations.find((y) => y.id === id); if (x) x.text = text; });
          M.toast('اتحفظت الملاحظة');
        };
      },
    });
  };
})(window);
