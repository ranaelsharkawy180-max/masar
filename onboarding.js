/* MASAR — onboarding: six progressive steps, skippable, useful in a minute */
(function (w) {
  const M = w.M;

  const DOMAIN_OPTS = [
    ['personal', 'حياتي الشخصية', 'بيت، علاقات، روتين'],
    ['study', 'دراسة وتعلّم', 'جامعة، كورسات، مذاكرة'],
    ['work', 'شغل ومهنة', 'وظيفة، فريلانس، كارير'],
    ['projects', 'مشاريع', 'حاجات بتبنيها بنفسك'],
    ['time', 'وقت ومسؤوليات', 'التزامات ومواعيد'],
  ];
  const CHALLENGES = [
    ['many-goals', 'أهداف كتير ومش عارفة أبدأ منين'],
    ['no-time', 'مهام أكتر من الوقت المتاح'],
    ['follow-through', 'صعب أكمّل الخطط'],
    ['balance', 'صعب أوازن بين مسؤوليات مختلفة'],
    ['restart', 'بخسر التقدّم بعد أي انقطاع'],
    ['prioritise', 'مش عارفة إيه الأهم'],
  ];

  M.onb = { step: 1, draft: null };
  M.onb.reset = () => {
    M.onb.step = 1;
    M.onb.draft = { domains: [], challenge: '', commitments: [], windows: [], goals: [], prefs: { proactive: true, frequency: 'calm', learning: true, copilot: true }, name: '' };
  };
  if (!M.onb.draft) M.onb.reset();

  const D = () => M.onb.draft;
  const DAYS = ['حد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

  M.onboarding = {
    html() {
      const step = M.onb.step, d = D();
      const total = 6;
      const pct = Math.round(((step - 1) / total) * 100);
      const body = [
        this.step1, this.step2, this.step3, this.step4, this.step5, this.step6,
      ][step - 1].call(this);
      return `<div class="onb">
        <div class="onb-top">
          <div class="brand" style="padding:0">
            <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 20 40" width="16" height="34" fill="none"><path d="M10 3v34" stroke="#CFC8B8" stroke-width="1.5" stroke-dasharray="3 4" stroke-linecap="round"/><circle cx="10" cy="4" r="3" fill="#2A4B45"/><circle cx="10" cy="20" r="3" fill="#A87B3A"/><circle cx="10" cy="36" r="2.6" fill="none" stroke="#2A4B45" stroke-width="1.5"/></svg></span>
            <span class="brand-text"><span class="brand-ar">مسار</span><span class="brand-en">MASAR</span></span>
          </div>
          <div class="onb-progress">
            <span class="tiny muted num">${step}/${total}</span>
            <span class="bar"><span style="width:${pct}%"></span></span>
          </div>
          <button class="btn quiet small" data-act="onb-skip">تخطّي الباقي</button>
        </div>
        <div class="onb-body"><div class="onb-card">${body}</div></div>
        <div class="onb-foot">
          <button class="btn quiet" data-act="onb-back" ${step === 1 ? 'disabled' : ''}>رجوع</button>
          <div class="row">
            ${[3, 4, 5, 6].includes(step) ? `<button class="btn quiet" data-act="onb-next">تخطّي الخطوة</button>` : ''}
            <button class="btn" data-act="onb-next">${step === total ? 'ابدأ مسار' : 'التالي'}</button>
          </div>
        </div>
      </div>`;
    },

    step1() {
      const d = D();
      return `<div>
        <div class="latin" style="margin-bottom:6px">STEP 1</div>
        <h1 class="onb-q">عايزة تنظّمي إيه في حياتك؟</h1>
        <p class="onb-sub">اختاري كل اللي ينطبق. ده بيحدد المجالات اللي مسار هيوزّع عليها وقتك.</p>
      </div>
      <div class="opt-grid">
        ${DOMAIN_OPTS.map(([k, t, s]) => `<button class="opt" data-act="onb-domain" data-v="${k}" aria-pressed="${d.domains.includes(k)}">
          <span class="box">${M.icon.check}</span><span>${t}<small>${s}</small></span>
        </button>`).join('')}
        <button class="opt" data-act="onb-all" aria-pressed="${d.domains.length === 5}"><span class="box">${M.icon.check}</span><span>كل حاجة<small>أختار كل المجالات</small></span></button>
      </div>
      <div class="field"><label for="onb-name">اسمك (اختياري)</label><input class="input" id="onb-name" value="${M.esc(d.name)}" placeholder="هستخدمه في الترحيب بس" data-act="onb-name"></div>`;
    },

    step2() {
      const d = D();
      return `<div>
        <div class="latin" style="margin-bottom:6px">STEP 2</div>
        <h1 class="onb-q">إيه أكتر حاجة بتتعبك دلوقتي؟</h1>
        <p class="onb-sub">مسار بيستخدم ده في أول اقتراحاته، وبيسألك بعدين لو محتاج توضيح.</p>
      </div>
      <div class="opt-grid">
        ${CHALLENGES.map(([k, t]) => `<button class="opt" data-act="onb-challenge" data-v="${k}" aria-pressed="${d.challenge === k}"><span class="box">${M.icon.check}</span><span>${t}</span></button>`).join('')}
      </div>`;
    },

    step3() {
      const d = D();
      return `<div>
        <div class="latin" style="margin-bottom:6px">STEP 3</div>
        <h1 class="onb-q">عندك التزامات ثابتة؟</h1>
        <p class="onb-sub">محاضرات، شغل، مواعيد متكررة. دي الوقت اللي مش متاح، ومسار بيحسبه قبل أي خطة.</p>
      </div>
      ${d.commitments.length ? `<div class="stack s">${d.commitments.map((c, i) => `<div class="row" style="justify-content:space-between;border:1px solid var(--line);border-radius:10px;padding:9px 12px;background:var(--surface)">
        <span class="small">${M.esc(c.title)} · ${c.start}–${c.end} · ${(c.days || []).map((x) => DAYS[x]).join('، ')}</span>
        <button class="mini-btn" data-act="onb-del-commitment" data-i="${i}">حذف</button>
      </div>`).join('')}</div>` : ''}
      <div class="card" style="background:var(--surface)">
        <div class="stack s">
          <div class="field"><label for="onb-c-title">اسم الالتزام</label><input class="input" id="onb-c-title" placeholder="محاضرات، شغل..."></div>
          <div class="row" style="gap:8px">
            <div class="field grow"><label for="onb-c-start">من</label><input class="input" id="onb-c-start" type="time" value="09:00"></div>
            <div class="field grow"><label for="onb-c-end">لـ</label><input class="input" id="onb-c-end" type="time" value="11:00"></div>
          </div>
          <div class="field"><span class="field-label">الأيام</span>
            <div class="row wrap" style="gap:5px">${DAYS.map((n, i) => `<button class="chip" data-act="onb-c-day" data-v="${i}" aria-pressed="false">${n}</button>`).join('')}</div>
          </div>
          <button class="btn ghost small" data-act="onb-add-commitment">${M.icon.plus} ضيفي الالتزام</button>
        </div>
      </div>`;
    },

    step4() {
      const d = D();
      return `<div>
        <div class="latin" style="margin-bottom:6px">STEP 4</div>
        <h1 class="onb-q">إمتى بتلاقي وقت تركيز فعلًا؟</h1>
        <p class="onb-sub">نوافذ الوقت دي هي أساس كل حساب للتحميل والزيادة. تقدري تعدّليها بعدين.</p>
      </div>
      ${d.windows.length ? `<div class="stack s">${d.windows.map((x, i) => `<div class="row" style="justify-content:space-between;border:1px solid var(--line);border-radius:10px;padding:9px 12px;background:var(--surface)">
        <span class="small">${['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][x.day]} · ${x.start}–${x.end}</span>
        <button class="mini-btn" data-act="onb-del-window" data-i="${i}">حذف</button>
      </div>`).join('')}</div>` : ''}
      <div class="card" style="background:var(--surface)">
        <div class="stack s">
          <div class="field"><label for="onb-w-day">اليوم</label>
            <select class="select" id="onb-w-day">${['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select>
          </div>
          <div class="row" style="gap:8px">
            <div class="field grow"><label for="onb-w-start">من</label><input class="input" id="onb-w-start" type="time" value="18:00"></div>
            <div class="field grow"><label for="onb-w-end">لـ</label><input class="input" id="onb-w-end" type="time" value="21:00"></div>
          </div>
          <button class="btn ghost small" data-act="onb-add-window">${M.icon.plus} ضيفي نافذة</button>
        </div>
      </div>`;
    },

    step5() {
      const d = D();
      return `<div>
        <div class="latin" style="margin-bottom:6px">STEP 5</div>
        <h1 class="onb-q">إيه أهدافك دلوقتي؟</h1>
        <p class="onb-sub">هدف أو هدفين كفاية للبداية. مش لازم خطة كاملة — هنبنيها مع بعض.</p>
      </div>
      ${d.goals.length ? `<div class="stack s">${d.goals.map((g, i) => `<div class="row" style="justify-content:space-between;border:1px solid var(--line);border-radius:10px;padding:9px 12px;background:var(--surface)">
        <span class="small">${M.esc(g.title)}${g.targetDate ? ' · ' + M.fmtDate(g.targetDate) : ''} · ${M.domainAr(g.domain)}</span>
        <button class="mini-btn" data-act="onb-del-goal" data-i="${i}">حذف</button>
      </div>`).join('')}</div>` : ''}
      <div class="card" style="background:var(--surface)">
        <div class="stack s">
          <div class="field"><label for="onb-g-title">الهدف</label><input class="input" id="onb-g-title" placeholder="مثال: أخلّص مشروع التخرج"></div>
          <div class="row" style="gap:8px">
            <div class="field grow"><label for="onb-g-date">تاريخ مستهدف (اختياري)</label><input class="input" id="onb-g-date" type="date"></div>
            <div class="field grow"><label for="onb-g-domain">المجال</label>
              <select class="select" id="onb-g-domain">${DOMAIN_OPTS.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
            </div>
          </div>
          <button class="btn ghost small" data-act="onb-add-goal">${M.icon.plus} ضيفي الهدف</button>
        </div>
      </div>`;
    },

    step6() {
      const d = D();
      return `<div>
        <div class="latin" style="margin-bottom:6px">STEP 6</div>
        <h1 class="onb-q">إزاي تحبي مسار يشتغل معاك؟</h1>
        <p class="onb-sub">كل ده قابل للتغيير من الإعدادات، ومفيش حاجة بتتقرر من غير موافقتك.</p>
      </div>
      <div class="card" style="background:var(--surface)">
        <div class="toggle">
          <span class="tl">اقتراحات استباقية<small>ملاحظات زي «حمل النهاردة أكبر من وقتك» أو «مهمة اتأجلت ٣ مرات».</small></span>
          <button class="switch" data-act="onb-pref" data-v="proactive" role="switch" aria-checked="${d.prefs.proactive}" aria-label="اقتراحات استباقية"></button>
        </div>
        <div class="toggle">
          <span class="tl">التعلّم من الاستخدام<small>مسار يحفظ ملاحظات من جلساتك وتقديراتك — وتقدري تحذفيها في أي وقت.</small></span>
          <button class="switch" data-act="onb-pref" data-v="learning" role="switch" aria-checked="${d.prefs.learning}" aria-label="التعلّم من الاستخدام"></button>
        </div>
        <div class="toggle">
          <span class="tl">مساعد مسار<small>زر «اسأل مسار» في كل صفحة.</small></span>
          <button class="switch" data-act="onb-pref" data-v="copilot" role="switch" aria-checked="${d.prefs.copilot}" aria-label="مساعد مسار"></button>
        </div>
        <div class="field" style="margin-top:12px">
          <span class="field-label">وتيرة الملاحظات</span>
          <select class="select" data-act="onb-freq">
            ${[['calm', 'هادية (الأهم بس)'], ['normal', 'عادية'], ['off', 'مقفولة']].map(([v, l]) => `<option value="${v}" ${d.prefs.frequency === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="notice">${M.icon.eye}<span>بياناتك بتتخزن في المتصفح ده بس. مفيش حسابات ولا رفع لأي سيرفر.</span></div>`;
    },

    finish(skipped) {
      const d = D();
      M.mutate('إنهاء الأونبوردينج', (s) => {
        s.onboarded = true;
        s.profile.name = d.name || '';
        s.profile.domains = d.domains.length ? d.domains : ['personal', 'study', 'work'];
        s.profile.challenge = d.challenge || '';
        s.profile.commitments = d.commitments;
        s.profile.windows = d.windows;
        s.profile.prefs = d.prefs;
        s.profile.startedAt = M.today();
        // goals need a direction: one per domain used
        const map = {};
        d.goals.forEach((g) => {
          const dom = g.domain || 'personal';
          if (!map[dom]) {
            const dir = { id: M.uid('dir'), title: M.domainAr(dom), why: '', createdAt: M.today() };
            s.dirs.push(dir); map[dom] = dir.id;
          }
          s.goals.push({ id: M.uid('goal'), dirId: map[dom], title: g.title, domain: dom, weight: 2, targetDate: g.targetDate || '', status: 'active', createdAt: M.today() });
        });
      });
      M.toast(skipped ? 'تمام، تقدر تكمّل البيانات بعدين من الإعدادات' : 'جاهزة. أول خطوة مستنياكي في مساحتي');
      location.hash = '#/space';
      M.render();
    },
  };
})(window);
