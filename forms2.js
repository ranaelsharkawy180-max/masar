/* MASAR — forms part 2: reality, rescheduling, conflicts, restart, simulator, ambient workflow */
(function (w) {
  const M = w.M;

  M.forms.reality = (date) => {
    const rc = M.realityCheck(date);
    const available = rc.cap.windowMin - rc.cap.fixedMin;
    M.sheet({
      wide: true,
      title: 'فحص الواقع',
      sub: M.fmtDate(rc.day, { weekday: true, year: true }),
      body: `<div class="stack">
        ${rc.known ? `
          <div class="cap-bar"><i style="width:${Math.min(100, Math.round((rc.load / Math.max(1, available)) * 100))}%;background:${rc.over ? 'var(--clay)' : 'var(--pine)'}"></i></div>
          <div class="kv">
            <div class="kv-row"><span class="k">وقت متاح (بعد الالتزامات)</span><span class="v num">${M.dur(available)}</span></div>
            <div class="kv-row"><span class="k">محجوز في التقويم</span><span class="v num">${M.dur(rc.cap.planMin)}</span></div>
            <div class="kv-row"><span class="k">مستحق بموعد النهاردة</span><span class="v num">${M.dur(rc.load)}</span></div>
            <div class="kv-row"><span class="k">الزيادة</span><span class="v num" style="${rc.over ? 'color:var(--clay)' : ''}">${rc.over ? M.dur(rc.overload) : 'لا يوجد'}</span></div>
          </div>
          ${rc.over ? `<div class="notice warn">${M.icon.alert}<span>الخطة أكبر من وقتك بـ ${M.dur(rc.overload)}. ده حساب من تقديراتك، مش حكم على طاقتك.</span></div>` : `<div class="notice calm">${M.icon.check}<span>الحمل داخل الوقت المتاح.</span></div>`}
        ` : `<div class="notice">${M.icon.alert}<span>مفيش نوافذ وقت مسجّلة، فمش قادر أقول فيه زيادة ولا لأ. من غير البيانات دي أي رقم هيكون تخمين.</span></div>`}
        ${rc.conflicts.length ? `<div><div class="label" style="margin-bottom:6px">تعارضات</div><div class="stack s">${rc.conflicts.map((c) => `<div class="notice warn">${M.icon.alert}<span>${c.kind === 'fixed' ? `حجز فوق «${M.esc(c.fixed.title)}»` : 'حجزين في نفس الوقت'}</span></div>`).join('')}</div></div>` : ''}
        <div><div class="label" style="margin-bottom:6px">البيانات المستخدمة</div>
          <ul class="factlist"><li>نوافذ التركيز المسجّلة ليوم ${M.dayName(rc.day)}: ${rc.cap.windows.length}</li><li>التزامات ثابتة: ${rc.cap.fixed.length}</li><li>حجوزات: ${rc.cap.blocks.length}</li><li>مهام بموعد النهاردة: ${M.q.dueOn(rc.day).length}</li></ul>
        </div>
      </div>`,
      foot: `${rc.over ? '<button class="btn" data-act="open-reschedule" data-date="' + rc.day + '">اقترح إعادة جدولة</button>' : ''}
        <button class="btn ghost" data-act="add-block" data-date="${rc.day}">احجز وقت</button>
        <button class="btn quiet" data-act="close-sheet">إغلاق</button>`,
    });
  };

  M.forms.reschedule = (date) => {
    const r = M.rescheduleOptions(date);
    if (!r.anything) {
      M.sheet({
        title: 'إعادة جدولة ذكية',
        sub: M.fmtDate(r.day, { weekday: true }),
        body: `<div class="empty"><h3>مفيش حجوزات تنقلها</h3><p>اليوم ده مفيهوش حجز وقت أصلاً. الحجز بيبدأ من مساحتي أو من مهمة.</p></div>`,
        foot: `<button class="btn ghost" data-act="add-block" data-date="${r.day}">احجز وقت</button><button class="btn quiet" data-act="close-sheet">إغلاق</button>`,
      });
      return;
    }
    const moveList = (o) => o.moves.length
      ? `<ul class="factlist change">${o.moves.map((m) => `<li>«${M.esc(m.task ? m.task.title : 'مهمة')}» ← ${M.fmtDate(m.to, { weekday: true, short: true })}</li>`).join('')}</ul>`
      : '<p class="small muted">مفيش حاجة هتتنقل.</p>';
    M.sheet({
      wide: true,
      title: 'إعادة جدولة ذكية',
      sub: `${M.fmtDate(r.day, { weekday: true })} · الزيادة ${r.rc.over ? M.dur(r.rc.overload) : 'لا يوجد'}`,
      body: `<div class="stack">
        <div class="notice">${M.icon.eye}<span>تلات بدائل. كل واحدة بتقول إيه هيتنقل وإيه هيفضل، ومفيش حاجة بتتطبق قبل موافقتك.</span></div>
        ${r.options.map((o) => `<div class="option-card">
          <div class="oh"><span class="ot">بديل ${o.key} — ${o.title}</span><span class="chip">${o.moves.length} نقل</span></div>
          <p class="small" style="margin-top:6px;color:var(--ink-2)">${M.esc(o.why)}</p>
          <div class="label" style="margin:10px 0 4px">هيتنقل</div>${moveList(o)}
          <div class="label" style="margin:10px 0 4px">هيفضل زي ما هو</div>
          <ul class="factlist">${o.stays.map((s) => `<li>${M.esc(s.task ? s.task.title : 'حجز')}</li>`).join('') || '<li>لا شيء</li>'}</ul>
          <div style="margin-top:10px"><button class="btn small" data-act="apply-reschedule" data-key="${o.key}" data-date="${r.day}">طبّق البديل ${o.key}</button></div>
        </div>`).join('')}
      </div>`,
      foot: `<button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
    });
  };

  M.applyReschedule = (date, key) => {
    const r = M.rescheduleOptions(date);
    const o = r.options.find((x) => x.key === key); if (!o) return;
    const moves = o.moves;
    M.confirm({
      title: `تطبيق البديل ${key}؟`,
      body: `هتتنقل ${moves.length} حجز، والباقي هيفضل زي ما هو.`,
      detail: `<ul class="factlist change" style="margin:0">${moves.map((m) => `<li>${M.esc(m.task ? m.task.title : 'حجز')} ← ${M.fmtDate(m.to)}</li>`).join('')}</ul>`,
      yes: 'طبّق',
    }).then((ok) => {
      if (!ok) return;
      M.closeSheet();
      M.mutate('إعادة جدولة', (s) => {
        moves.forEach((m) => { const b = s.blocks.find((x) => x.id === m.block.id); if (b) b.date = m.to; });
      });
      M.toast(`اتنقل ${moves.length} حجز`, { label: 'تراجع', run: () => M.undo() });
    });
  };

  M.forms.conflict = () => {
    const cs = M.goalConflicts();
    M.sheet({
      wide: true,
      title: 'تعارض الأهداف',
      sub: 'المنافسة على الوقت. القرار ليكي.',
      body: cs.length ? `<div class="stack">${cs.map((c) => `<div class="option-card">
        <div class="oh"><span class="ot">${M.esc(c.a.goal.title)} × ${M.esc(c.b.goal.title)}</span><span class="chip">${Math.round(c.share * 100)}% من الوقت</span></div>
        <ul>
          <li>«${M.esc(c.a.goal.title)}»: ${M.dur(c.a.mins)} متبقي${c.a.nearest ? ` · أقرب موعد ${M.fmtDate(c.a.nearest)}` : ''}</li>
          <li>«${M.esc(c.b.goal.title)}»: ${M.dur(c.b.mins)} متبقي${c.b.nearest ? ` · أقرب موعد ${M.fmtDate(c.b.nearest)}` : ''}</li>
          <li>${M.esc(c.why)}</li>
          ${c.near ? '<li>المواعيد قريبة من بعض، فالضغط هيبان في نفس الأسبوع.</li>' : ''}
        </ul>
        <div class="row wrap" style="gap:6px;margin-top:10px">
          <button class="mini-btn" data-act="focus-goal" data-goal="${c.a.goal.id}">ركّزي على «${M.esc(c.a.goal.title.slice(0, 18))}»</button>
          <button class="mini-btn" data-act="focus-goal" data-goal="${c.b.goal.id}">ركّزي على «${M.esc(c.b.goal.title.slice(0, 18))}»</button>
        </div>
      </div>`).join('')}
      <p class="tiny muted">مسار مش هيقرر بدالك أنهي هدف أهم. اختيارك بيغيّر خطة الأسبوع، وبيظهر في محرك الأولوية.</p>
      </div>` : `<div class="empty"><h3>مفيش تعارض</h3><p>الأهداف الحالية مش بتتنافس على نفس الوقت بحسب بياناتك.</p></div>`,
      foot: `<button class="btn quiet" data-act="close-sheet">إغلاق</button>`,
    });
  };

  M.forms.restart = () => {
    const r = M.restartPlan();
    if (!r.count) {
      M.sheet({ title: 'بروتوكول الاستكمال', body: `<div class="empty"><h3>مفيش مهام متأخرة</h3><p>مفيش حاجة محتاجة استكمال. لو حصل انقطاع، هتلاقي المهام هنا.</p></div>`, foot: `<button class="btn quiet" data-act="close-sheet">إغلاق</button>` });
      return;
    }
    const decisions = M.restartDecisions || (M.restartDecisions = {});
    const undecided = r.overdue.filter((t) => !decisions[t.id]);
    M.sheet({
      wide: true,
      title: 'بروتوكول الاستكمال',
      sub: `${r.count} مهمة فات موعدها · ${M.dur(r.totalMin)} تقديري`,
      body: `<div class="stack">
        <div class="notice">${M.icon.alert}<span>مش هنقل كل المهام المتأخرة للنهاردة. كل مهمة محتاجة قرار منك: تكمّليها، تأجّليها، أو تسيبيها.</span></div>
        ${r.overdue.map((t) => `<div class="card" style="padding:13px 14px;background:var(--surface-2)">
          <div class="row" style="justify-content:space-between;gap:10px">
            <span class="small" style="font-weight:700;flex:1">${M.esc(t.title)}<br><span class="tiny muted">${M.dur(t.estimate)} · فات موعدها ${Math.abs(M.diffDays(t.due, M.today()))} يوم${t.postponed ? ` · اتأجلت ${M.times(t.postponed)}` : ''}</span></span>
          </div>
          <div class="row wrap" style="gap:5px;margin-top:9px">
            ${[['keep', 'لسه مهمة'], ['later', 'أجّلها'], ['drop', 'مش مهمة خلاص']].map(([k, l]) => `<button class="chip ${decisions[t.id] === k ? 'pine' : ''}" data-act="restart-decide" data-id="${t.id}" data-v="${k}">${l}</button>`).join('')}
          </div>
        </div>`).join('')}
        <div class="notice calm">${M.icon.calendar}<span>الوقت المتاح الأسبوع ده: ${r.week.known ? M.dur(r.week.free) : 'غير مسجّل'}. الخطة الجديدة هتتحسب على الأساس ده.</span></div>
      </div>`,
      foot: `<button class="btn" id="restart-build" ${undecided.length ? 'disabled' : ''}>ابنِ خطة واقعية</button>
        <span class="spacer"></span><button class="btn quiet" data-act="close-sheet">لاحقًا</button>`,
      onMount: () => {
        const b = M.$('#restart-build');
        if (b) b.onclick = () => M.buildRestartPlan();
      },
    });
  };

  M.buildRestartPlan = () => {
    const r = M.restartPlan();
    const decisions = M.restartDecisions || {};
    const keep = r.overdue.filter((t) => decisions[t.id] === 'keep');
    const later = r.overdue.filter((t) => decisions[t.id] === 'later');
    const drop = r.overdue.filter((t) => decisions[t.id] === 'drop');
    M.confirm({
      title: 'تطبيق خطة الاستكمال؟',
      body: `${keep.length} هتترتب في الأيام الجاية، ${later.length} هتتأجل أسبوع، ${drop.length} هتتقفل كغير مهمة.`,
      detail: `<ul class="factlist change" style="margin:0">${keep.map((t) => `<li>${M.esc(t.title)} ← ${M.fmtDate(M.nextFreeDay(t.estimate), { weekday: true, short: true })}</li>`).join('')}</ul>`,
      yes: 'طبّق',
    }).then((ok) => {
      if (!ok) return;
      M.closeSheet();
      M.mutate('خطة استكمال', (s) => {
        keep.forEach((t) => { const x = s.tasks.find((y) => y.id === t.id); if (x) x.due = M.nextFreeDay(x.estimate); });
        later.forEach((t) => { const x = s.tasks.find((y) => y.id === t.id); if (x) { x.due = M.addDays(M.today(), 7); x.postponed = (x.postponed || 0) + 1; } });
        drop.forEach((t) => { const x = s.tasks.find((y) => y.id === t.id); if (x) x.status = 'dropped'; });
      });
      M.restartDecisions = {};
      M.toast('اتعملت خطة الاستكمال', { label: 'تراجع', run: () => M.undo() });
    });
  };

  M.forms.simulator = () => {
    const horizon = M.capacityRange(M.today(), 14);
    M.sheet({
      wide: true,
      title: 'محاكي القرارات',
      sub: 'قرار + اختيارات. الحساب من وقتك المتبقي، مش تنبؤ بالمستقبل.',
      body: `<div class="stack">
        <div class="field"><label for="s-title">القرار</label><input class="input" id="s-title" placeholder="مثال: أبدأ مشروع جديد الشهر ده؟"></div>
        ${[1, 2, 3].map((i) => `<div class="row" style="gap:8px">
          <div class="field grow"><label for="s-o${i}">اختيار ${i}</label><input class="input" id="s-o${i}" placeholder="${i === 1 ? 'أبدأ الشهر ده' : i === 2 ? 'أبدأ الشهر الجاي' : 'مأجّله' }"></div>
          <div class="field" style="width:120px"><label for="s-t${i}">وقت (دقيقة/أسبوع)</label><input class="input" id="s-t${i}" type="number" min="0" step="30" value="${i === 1 ? 300 : i === 2 ? 300 : 0}"></div>
        </div>`).join('')}
        <div class="notice">${M.icon.eye}<span>الوقت المتاح في أسبوعين: ${horizon.known ? M.dur(horizon.free) : 'غير مسجّل'}. الاختيارات اللي محتاجة وقت أكتر من ده هتظهر كضغط على السعة.</span></div>
      </div>`,
      foot: `<button class="btn" id="s-save">قارني</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`,
      onMount: () => {
        M.$('#s-save').onclick = () => {
          const title = M.$('#s-title').value.trim(); if (!title) { M.toast('اكتبي القرار'); return; }
          const options = [1, 2, 3].map((i) => ({ label: M.$(`#s-o${i}`).value.trim(), mins: Number(M.$(`#s-t${i}`).value) || 0 })).filter((o) => o.label);
          if (options.length < 2) { M.toast('محتاجة اختيارين على الأقل'); return; }
          M.closeSheet();
          M.mutate('محاكاة قرار', (s) => {
            s.decisions.push({
              id: M.uid('d'), title, at: new Date().toISOString(), options,
              horizon: { free: horizon.free, known: horizon.known },
            });
          });
          M.forms.decision(M.state.decisions[M.state.decisions.length - 1].id);
        };
      },
    });
  };

  M.forms.decision = (id) => {
    const d = M.state.decisions.find((x) => x.id === id); if (!d) return;
    const twoWeeks = d.horizon.free * 2 || 0;
    M.sheet({
      wide: true,
      title: d.title,
      sub: `اتعملت ${M.fmtDate(d.at.slice(0, 10))}`,
      body: `<div class="stack">
        ${d.options.map((o) => {
          const twoWeekLoad = o.mins * 2;
          const pressure = twoWeeks ? Math.round((twoWeekLoad / twoWeeks) * 100) : null;
          return `<div class="option-card">
            <div class="oh"><span class="ot">${M.esc(o.label)}</span><span class="chip ${pressure > 100 ? 'clay' : ''}">${pressure == null ? 'سعة غير معروفة' : pressure + '% من وقتك'}</span></div>
            <ul>
              <li>وقت أسبوعي مطلوب: ${M.dur(o.mins)}</li>
              <li>على أسبوعين: ${M.dur(twoWeekLoad)}${twoWeeks ? ` من ${M.dur(twoWeeks)} متاح` : ''}</li>
              <li>${pressure != null && pressure > 100 ? 'ده أكتر من وقتك المتاح — هيحتاج تلغي حاجة أو تأجلي.' : 'داخل السعة المتاحة حسابيًا.'}</li>
            </ul>
          </div>`;
        }).join('')}
        <div><div class="label" style="margin-bottom:6px">افتراضات</div><ul class="factlist assume">
          <li>الوقت المطلوب لكل اختيار إنتي اللي كتبتيه، مسار مأخدوش من مكان تاني.</li>
          <li>الحساب بيفترض إن الحمل ثابت كل أسبوع.</li>
          <li>مفيش تنبؤ بالنتيجة — دي مقارنة وقت وسعة بس.</li>
        </ul></div>
      </div>`,
      foot: `<button class="btn quiet" data-act="close-sheet">إغلاق</button>`,
    });
  };

  /* ---------- ambient + copilot workflow: repeated postponement ---------- */
  M.forms.postponeExplore = (taskId, step) => {
    const t = M.q.task(taskId);
    if (!t) return;
    const st = M.postponeState && M.postponeState.taskId === taskId ? M.postponeState : (M.postponeState = { taskId, step: 1, reason: '' });
    st.step = step || st.step;
    const cap = M.capacity(M.today());
    const dec = M.decompose(t);

    const bodyFor = () => {
      if (st.step === 1 || st.step === 2) {
        return `<div class="stack">
          <div class="notice warn">${M.icon.spark}<span>لاحظت إن «${M.esc(t.title)}» اتأجلت ${M.times(t.postponed || 2)}. في حاجة مخلياكي صعب تبدأي؟</span></div>
          <div><div class="label" style="margin-bottom:6px">اللي شوفته في بياناتك</div>
            <ul class="factlist">
              <li>المدة التقديرية: ${M.dur(t.estimate)}</li>
              <li>${t.due ? `الموعد: ${M.fmtDate(t.due)} (${M.relDate(t.due)})` : 'مفيش موعد نهائي محدد'}</li>
              <li>${(t.dependsOn || []).length ? `مستنية ${t.dependsOn.length} مهمة تخلص` : 'مفيش اعتماديات'}</li>
              <li>${cap.known ? `الوقت الفاضي النهاردة: ${M.dur(cap.free)}` : 'مفيش نوافذ وقت مسجّلة'}</li>
            </ul>
          </div>
          <div class="notice">${M.icon.eye}<span>مش هفترض السبب. قوليلي إيه اللي بيحصل، وأنا أبني الاقتراح على كلامك.</span></div>
        </div>`;
      }
      if (st.step === 3) {
        return `<div class="stack">
          <div class="field"><label for="pe-reason">إيه اللي مخلياكي صعب تبدأي؟</label>
            <textarea class="textarea" id="pe-reason" placeholder="اكتبي بحريّتك">${M.esc(st.reason)}</textarea>
          </div>
          <div class="row wrap" style="gap:5px">
            ${['كبيرة أوي', 'مش واضحة', 'مش عارفة أبدأ منين', 'مفيش وقت', 'مش متحمسة ليها'].map((x) => `<button class="chip" data-act="pe-reason" data-v="${x}">${x}</button>`).join('')}
          </div>
        </div>`;
      }
      if (st.step === 4) {
        return `<div class="stack">
          <div class="notice calm">${M.icon.scale}<span><b>اللي فهمته:</b> ${M.esc(st.reason || 'لسه مفيش سبب واضح')}. لو المشكلة في الحجم أو الوضوح، الحل مش تأجيل تاني — الحل تقسيم.</span></div>
          <div><div class="label" style="margin-bottom:6px">مقترح: ${dec.parts.length} خطوات</div>
            <div class="stack s">${dec.parts.map((p) => `<div class="row" style="justify-content:space-between"><span class="small">${M.esc(p.title)}</span><span class="chip">${M.dur(p.estimate)}</span></div>`).join('')}</div>
          </div>
          <div class="notice">${M.icon.eye}<span>الخطوات دي مقترح من عنوان المهمة ومدتها. تقدر تعدّلها بعد الإنشاء.</span></div>
        </div>`;
      }
      return `<div class="stack">
        <div class="notice calm">${M.icon.check}<span>جاهز للتطبيق. هعمل ${dec.parts.length} خطوات، وهحجز أول خطوة في أقرب وقت فاضي.</span></div>
        <div><div class="label" style="margin-bottom:6px">هيتغير إيه</div><ul class="factlist change">
          <li>${dec.parts.length} مهام فرعية تحت «${M.esc(t.title)}».</li>
          <li>حجز ${M.dur(dec.parts[0].estimate)} في ${M.fmtDate(M.nextFreeDay(dec.parts[0].estimate), { weekday: true, short: true })}.</li>
          <li>المهمة الأصلية تفضل مكانها، وتقدري تقفليها بعد ما الخطوات تخلص.</li>
          <li>${M.state.profile.prefs.learning ? 'هتتسجل ملاحظة إن التقسيم ساعد (لو كمّلتي).' : 'التعلّم مقفول، فمش هتتسجل ملاحظة.'}</li>
        </ul></div>
      </div>`;
    };

    const footFor = () => {
      if (st.step <= 2) return `<button class="btn" data-act="pe-next">يلا نتكلم</button><button class="btn quiet" data-act="close-sheet">مش دلوقتي</button>`;
      if (st.step === 3) return `<button class="btn" data-act="pe-next">كمّل</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`;
      if (st.step === 4) return `<button class="btn" data-act="pe-approve">موافقة، اعمل الخطوات</button><button class="btn quiet" data-act="close-sheet">إلغاء</button>`;
      return `<button class="btn quiet" data-act="close-sheet">تم</button>`;
    };

    M.sheet({
      wide: true,
      title: 'مهمة بتتأجل',
      sub: `خطوة ${Math.min(st.step, 5)} من ٥ · «${t.title}»`,
      body: bodyFor(),
      foot: footFor(),
      onMount: (root) => {
        const ta = root.querySelector('#pe-reason');
        if (ta) ta.oninput = () => { st.reason = ta.value; };
      },
    });
  };
})(window);
