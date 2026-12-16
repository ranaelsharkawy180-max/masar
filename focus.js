/* MASAR — focus mode: one action, full screen, real session record */
(function (w) {
  const M = w.M;
  let timer = null;
  let st = null;

  const mmss = (sec) => {
    const m = Math.floor(Math.abs(sec) / 60), s = Math.abs(sec) % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  M.focus = {
    start(taskId, minutes) {
      const task = M.q.task(taskId);
      if (!task) { M.toast('المهمة مش موجودة'); return; }
      const planned = minutes || task.estimate || 45;
      st = { taskId, planned, left: planned * 60, running: true, note: '', startedAt: new Date().toISOString() };
      this.render();
      this.tick();
    },
    tick() {
      clearInterval(timer);
      timer = setInterval(() => {
        if (!st || !st.running) return;
        st.left -= 1;
        const n = M.$('#focus-time');
        if (n) n.textContent = st.left < 0 ? '+' + mmss(st.left) : mmss(st.left);
        const ring = M.$('#focus-ring-fg');
        if (ring) {
          const pct = Math.max(0, Math.min(1, 1 - st.left / (st.planned * 60)));
          ring.setAttribute('stroke-dashoffset', String(2 * Math.PI * 92 * (1 - pct)));
        }
        if (st.left === 0) M.announce('خلص الوقت المحدد');
      }, 1000);
    },
    toggle() { if (!st) return; st.running = !st.running; this.render(); },
    render() {
      if (!st) return;
      const task = M.q.task(st.taskId);
      const goal = task && task.goalId ? M.q.goal(task.goalId) : null;
      const root = M.$('#overlay-root');
      root.hidden = false;
      root.innerHTML = `
        <div class="focus-root" role="dialog" aria-modal="true" aria-label="جلسة تركيز">
          <div class="focus-inner">
            <div class="focus-card">
              <div class="focus-meta">جلسة تركيز · ${M.dur(st.planned)}${goal ? ' · ' + M.esc(goal.title) : ''}</div>
              <div class="focus-ring">
                <svg viewBox="0 0 200 200" aria-hidden="true">
                  <circle cx="100" cy="100" r="92" stroke="rgba(239,237,228,.16)" stroke-width="4" fill="none"/>
                  <circle id="focus-ring-fg" cx="100" cy="100" r="92" stroke="#C9A063" stroke-width="4" fill="none" stroke-linecap="round"
                    stroke-dasharray="${(2 * Math.PI * 92).toFixed(0)}" stroke-dashoffset="${(2 * Math.PI * 92).toFixed(0)}"/>
                </svg>
                <div>
                  <div class="focus-time" id="focus-time">${st.left < 0 ? '+' : ''}${mmss(st.left)}</div>
                </div>
              </div>
              <div class="focus-task">${M.esc(task ? task.title : 'مهمة محذوفة')}</div>
              <textarea class="focus-note" id="focus-note" placeholder="ملاحظات سريعة أثناء الشغل (اختياري)">${M.esc(st.note)}</textarea>
              <div class="focus-actions">
                <button class="btn" data-act="focus-toggle">${st.running ? M.icon.pause + ' إيقاف مؤقت' : M.icon.play + ' كمّل'}</button>
                <button class="btn brass" data-act="focus-complete">${M.icon.check} خلّصت</button>
                <button class="btn" data-act="focus-exit">خروج</button>
              </div>
            </div>
          </div>
        </div>`;
      const note = M.$('#focus-note');
      if (note) note.oninput = () => { st.note = note.value; };
      // restore ring offset after re-render
      const ring = M.$('#focus-ring-fg');
      if (ring) {
        const pct = Math.max(0, Math.min(1, 1 - st.left / (st.planned * 60)));
        ring.setAttribute('stroke-dashoffset', String(2 * Math.PI * 92 * (1 - pct)));
      }
    },
    finish(completed) {
      if (!st) return;
      const actual = Math.max(1, Math.round((st.planned * 60 - Math.max(0, st.left)) / 60)) || (completed ? st.planned : 1);
      const snap = Object.assign({}, st);
      clearInterval(timer);
      st = null;
      const root = M.$('#overlay-root'); root.hidden = true; root.innerHTML = '';
      M.mutate(completed ? 'إنهاء جلسة تركيز' : 'إنهاء جلسة بدون إكمال', (s) => {
        s.sessions.push({ id: M.uid('s'), taskId: snap.taskId, started: snap.startedAt, planned: snap.planned, actual, completed: !!completed, note: snap.note || '' });
        if (completed) {
          const t = s.tasks.find((x) => x.id === snap.taskId);
          if (t) { t.status = 'done'; t.doneAt = new Date().toISOString(); }
          s.blocks = s.blocks.filter((b) => b.taskId !== snap.taskId);
        }
      });
      M.toast(completed ? `اتسجلت ${M.dur(actual)} على المهمة، وخلصت.` : `اتسجلت ${M.dur(actual)} في السجل.`, { label: 'تراجع', run: () => M.undo() });
    },
    exit() {
      if (!st) return;
      const left = st.left;
      const planned = st.planned;
      if (left >= planned * 60 - 60) { // less than a minute in: just close
        clearInterval(timer); st = null;
        const root = M.$('#overlay-root'); root.hidden = true; root.innerHTML = '';
        return;
      }
      M.confirm({
        title: 'تسيب الجلسة؟',
        body: 'الشغل اللي عملتيه هيتسجل في سجلك.',
        yes: 'سجّل واخرج',
        no: 'ارجع للجلسة',
      }).then((ok) => {
        if (ok) { M.focus.finish(false); } else { M.focus.render(); }
      });
    },
  };
})(window);
