/* MASAR — view: ذكاء مسار (intelligence centre) + settings */
(function (w) {
  const M = w.M;

  const insightRow = (i) => `
    <div class="insight ${i.sev === 'high' ? 'sev-high' : ''}">
      <div class="insight-mark">${M.icon.spark}</div>
      <div class="insight-body">
        <div class="insight-text">${M.esc(i.text)}</div>
        <div class="insight-why">${M.esc(i.why)}</div>
        <div class="insight-acts">
          ${(i.acts || []).filter((a) => a !== 'dismiss').map((a) => {
            const map = { reality: ['شوف الحمل', 'open-reality'], reschedule: ['إعادة جدولة', 'open-reschedule'], restart: ['بروتوكول الاستكمال', 'open-restart'], settings: ['سجّلي وقتك', 'open-windows'], conflict: ['المقارنة', 'open-conflict'], profile: ['ملف التنظيم', 'go-intel-profile'], 'explore-postpone': ['نشوف مع بعض', 'explore-postpone'], 'open-goal': ['افتح الهدف', 'open-goal'], 'open-task': ['افتح المهمة', 'open-task'] };
            const [label, act] = map[a] || [a, a];
            return `<button class="btn ghost" data-act="${act}" data-key="${M.esc(i.key)}" ${i.taskId ? `data-id="${i.taskId}"` : ''} ${i.goalId ? `data-goal="${i.goalId}"` : ''}>${M.esc(label)}</button>`;
          }).join('')}
          <button class="btn quiet" data-act="dismiss-insight" data-key="${M.esc(i.key)}">تجاهل</button>
        </div>
      </div>
    </div>`;

  M.views.intel = () => {
    const s = M.state;
    const insights = M.computeInsights();
    const rc = M.realityCheck(M.today());
    const conflicts = M.goalConflicts();
    const drift = M.estimateDrift();
    const obs = s.observations || [];
    const available = rc.cap.windowMin - rc.cap.fixedMin;

    return `
      <header class="station-head">
        <div class="station-mark">${M.icon.intel}</div>
        <div class="station-copy">
          <div class="latin">MASAR INTELLIGENCE</div>
          <h1 class="h-display">ذكاء مسار</h1>
          <p>كل طبقة الذكاء في مكان واحد: مساعد بثلاث أوضاع، ملاحظات استباقية، فحص واقع، مقارنة قرارات، وملف تنظيمك.</p>
        </div>
      </header>

      <div class="intel-grid">
        <section class="intel-card">
          <h2>مساعد مسار</h2>
          <div class="sub">كل وضع بيبني مقترح حقيقي من بياناتك المخزنة، وبيعرض البيانات اللي استخدمها والافتراضات وما هيتغير.</div>
          <div class="mode-list">
            <button class="mode-btn" data-act="open-copilot" data-mode="plan">
              <span class="mi">${M.icon.calendar}</span>
              <span><span class="mt">وضع التخطيط</span><small>خططي يومك أو أسبوعك، أو قولي عندك كام دقيقة وأنا أقترح جدول.</small></span>
            </button>
            <button class="mode-btn" data-act="open-copilot" data-mode="think">
              <span class="mi">${M.icon.scale}</span>
              <span><span class="mt">وضع التفكير</span><small>ليه التقدّم واقف، أنهي هدف يستحق التركيز، تأجّل مهمة ولا لأ.</small></span>
            </button>
            <button class="mode-btn" data-act="open-copilot" data-mode="execute">
              <span class="mi">${M.icon.play}</span>
              <span><span class="mt">وضع التنفيذ</span><small>تقسيم مهمة لخطوات، بدء جلسة تركيز، تحويل خطة لمهام.</small></span>
            </button>
          </div>
          <div class="notice" style="margin-top:12px">${M.icon.alert}<span><b>المحادثة الحرة مش موصولة بعد.</b> الأوضاع دي بتشتغل كأسطح منظّمة مبنية على بياناتك، مش شات مفتوح. لو حبيتي شات حر، ده محتاج موديل لغوي متوصل.</span></div>
        </section>

        <section class="intel-card">
          <h2>فحص الواقع</h2>
          <div class="sub">النهاردة: ${rc.known ? `${M.dur(available)} متاح` : 'الوقت غير مسجّل'} · ${M.dur(rc.load)} مستحق</div>
          ${rc.known ? `
            <div class="cap-bar"><i style="width:${Math.min(100, Math.round((rc.load / Math.max(1, available)) * 100))}%;background:${rc.over ? 'var(--clay)' : 'var(--pine)'}"></i></div>
            <div class="kv" style="margin-top:12px">
              <div class="kv-row"><span class="k">محجوز</span><span class="v num">${M.dur(rc.cap.planMin)}</span></div>
              <div class="kv-row"><span class="k">مستحق بموعد النهاردة</span><span class="v num">${M.dur(rc.load)}</span></div>
              <div class="kv-row"><span class="k">الزيادة</span><span class="v num" style="${rc.over ? 'color:var(--clay)' : ''}">${rc.over ? M.dur(rc.overload) : 'لا يوجد'}</span></div>
            </div>
            ${rc.over ? `<div class="notice warn" style="margin-top:12px">${M.icon.alert}<span>الخطة أكبر من وقتك. <button class="mini-btn" data-act="open-reschedule">اقتراحات إعادة جدولة</button></span></div>` : ''}
          ` : `<div class="notice" style="margin-top:8px">${M.icon.alert}<span>عشان أحسب الزيادة، محتاج أعرف وقتك المتاح. <button class="mini-btn" data-act="open-windows">سجّليه</button></span></div>`}
        </section>

        <section class="intel-card">
          <h2>كاشف تعارض الأهداف</h2>
          <div class="sub">بيوضّح المنافسة على الوقت، ومش بيقرر بدالك.</div>
          ${conflicts.length ? `<div class="stack s">${conflicts.map((c) => `<div class="option-card">
            <div class="oh"><span class="ot">${M.esc(c.a.goal.title)} × ${M.esc(c.b.goal.title)}</span></div>
            <ul>
              <li>${M.esc(c.a.goal.title)}: ${M.dur(c.a.mins)} متبقي</li>
              <li>${M.esc(c.b.goal.title)}: ${M.dur(c.b.mins)} متبقي</li>
              <li>${M.esc(c.why)}</li>
            </ul>
          </div>`).join('')}
          <p class="tiny muted" style="margin-top:8px">القرار ليكي: أنهي هدف ياخد التركيز الأسبوع ده؟ مسار مش هيختار.</p>
          </div>` : `<p class="small muted">مفيش تعارض واضح بين الأهداف حاليًا.</p>`}
        </section>

        <section class="intel-card">
          <h2>محاكي القرارات</h2>
          <div class="sub">قارني قرارين أو تلاتة بأثرهم على وقتك وأهدافك. مش تنبؤ، بس حساب.</div>
          <button class="btn ghost small" data-act="open-simulator">${M.icon.scale} ابدأي مقارنة</button>
          ${s.decisions.length ? `<div class="stack s" style="margin-top:12px">${s.decisions.slice(-3).reverse().map((d) => `<div class="row" style="justify-content:space-between"><span class="small">${M.esc(d.title)}</span><button class="mini-btn" data-act="open-decision" data-id="${d.id}">فتح</button></div>`).join('')}</div>` : ''}
        </section>
      </div>

      <section style="margin-top:22px">
        <div class="panel-head"><h2>ملاحظات استباقية</h2><span class="latin">AMBIENT</span></div>
        <div class="stack">${insights.length ? insights.map(insightRow).join('') : `<div class="insight"><div class="insight-mark">${M.icon.check}</div><div class="insight-body"><div class="insight-text">مفيش ملاحظات جديدة.</div><div class="insight-why">بتراجع الحمل، التأجيل، التعارض، والأهداف الواقفة.</div></div></div>`}</div>
      </section>

      <section style="margin-top:26px" id="profile">
        <div class="panel-head"><h2>ملف التنظيم الشخصي</h2><span class="latin">ORGANISATION PROFILE</span></div>
        <div class="intel-grid">
          <section class="intel-card">
            <div class="sub">ملاحظات مبنية على استخدامك. كل واحدة تقدري تعدّليها أو تحذفيها.</div>
            ${obs.length ? obs.map((o) => `<div class="profile-item">
              <div class="pt">${M.esc(o.text)}<small>${o.kind === 'estimate' ? 'من مقارنة التقدير بالوقت الفعلي' : 'ملاحظة محفوظة'} · ${M.fmtDate(o.at)}</small></div>
              <button class="mini-btn" data-act="edit-observation" data-id="${o.id}">تعديل</button>
              <button class="mini-btn" data-act="del-observation" data-id="${o.id}">حذف</button>
            </div>`).join('') : `<p class="small muted">مفيش ملاحظات محفوظة لسه. مسار بيجمعها لما يكون في بيانات كفاية.</p>`}
            <button class="btn ghost small" data-act="learn-now" style="margin-top:12px">${M.icon.spark} حدّثي الملاحظات من بياناتي</button>
            ${drift.enough ? `<div class="notice" style="margin-top:12px">${M.icon.spark}<span>متوسط الوقت الفعلي ${drift.pct > 0 ? 'أطول' : 'أقصر'} من تقديرك بـ ${Math.abs(drift.pct)}% في ${drift.n} جلسة. <button class="mini-btn" data-act="save-drift">احفظيها كملاحظة</button></span></div>` : ''}
            <div class="toggle" style="margin-top:10px">
              <span class="tl">التعلّم من الاستخدام<small>لو مقفول، مسار مش هيحفظ ملاحظات من جلساتك ولا تقديراتك.</small></span>
              <button class="switch" data-act="toggle-learning" role="switch" aria-checked="${s.profile.prefs.learning}" aria-label="التعلّم من الاستخدام"></button>
            </div>
          </section>
          <section class="intel-card">
            <div class="sub">تفضيلات الذكاء الاصطناعي.</div>
            <div class="toggle">
              <span class="tl">اقتراحات استباقية<small>ملاحظات زي الحمل الزيادة والمهام المتأجلة.</small></span>
              <button class="switch" data-act="toggle-proactive" role="switch" aria-checked="${s.profile.prefs.proactive}" aria-label="اقتراحات استباقية"></button>
            </div>
            <div class="toggle">
              <span class="tl">وصول المساعد<small>لو مقفول، زر «اسأل مسار» بيختفي.</small></span>
              <button class="switch" data-act="toggle-copilot" role="switch" aria-checked="${s.profile.prefs.copilot}" aria-label="وصول المساعد"></button>
            </div>
            <div class="field" style="margin-top:12px">
              <span class="field-label">وتيرة الملاحظات</span>
              <select class="select" data-act="set-frequency">
                ${[['calm', 'هادية (الأهم بس)'], ['normal', 'عادية'], ['off', 'مقفولة']].map(([v, l]) => `<option value="${v}" ${s.profile.prefs.frequency === v ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
            <div class="notice" style="margin-top:12px">${M.icon.eye}<span>كل بياناتك في المتصفح ده بس. مفيش حاجة بتترفع لأي سيرفر.</span></div>
          </section>
        </div>
      </section>
    `;
  };

  M.views.settings = () => {
    const s = M.state;
    const wd = ['حد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
    return `
      <header class="station-head">
        <div class="station-mark">${M.icon.layers}</div>
        <div class="station-copy">
          <div class="latin">SETTINGS</div>
          <h1 class="h-display">الإعدادات</h1>
          <p>الوقت المتاح، الالتزامات، والتفضيلات. كل حاجة هنا بتغيّر طريقة حساب التوصيات.</p>
        </div>
      </header>

      <div class="intel-grid">
        <section class="intel-card">
          <h2>نوافذ وقت التركيز</h2>
          <div class="sub">الأوقات اللي بتقدري تشتغلي فيها فعلًا. الحسابات كلها مبنية عليها.</div>
          ${s.profile.windows.length ? `<div class="stack s">${s.profile.windows.map((x, i) => `<div class="row" style="justify-content:space-between;border:1px solid var(--line-soft);border-radius:9px;padding:8px 10px;background:var(--surface)">
            <span class="small">${['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][x.day]} · ${x.start}–${x.end}</span>
            <button class="mini-btn" data-act="del-window" data-i="${i}">حذف</button>
          </div>`).join('')}</div>` : `<p class="small muted">مفيش نوافذ مسجّلة. من غيرها مسار مش هيقدر يحسب الحمل.</p>`}
          <button class="btn ghost small" data-act="open-windows" style="margin-top:12px">${M.icon.plus} ضيفي نافذة</button>
        </section>

        <section class="intel-card">
          <h2>الالتزامات الثابتة</h2>
          <div class="sub">محاضرات، شغل، مواعيد متكررة.</div>
          ${s.profile.commitments.length ? `<div class="stack s">${s.profile.commitments.map((c) => `<div class="row" style="justify-content:space-between;border:1px solid var(--line-soft);border-radius:9px;padding:8px 10px;background:var(--surface)">
            <span class="small">${M.esc(c.title)} · ${c.start}–${c.end} · ${(c.days || []).map((d) => wd[d]).join('، ')}</span>
            <button class="mini-btn" data-act="del-commitment" data-id="${c.id}">حذف</button>
          </div>`).join('')}</div>` : `<p class="small muted">مفيش التزامات مسجّلة.</p>`}
          <button class="btn ghost small" data-act="open-commitments" style="margin-top:12px">${M.icon.plus} ضيفي التزام</button>
        </section>

        <section class="intel-card">
          <h2>بياناتك</h2>
          <div class="sub">كل حاجة محفوظة في المتصفح ده (localStorage).</div>
          <div class="stack s">
            <button class="btn ghost small" data-act="export-data">${M.icon.down} تصدير نسخة (JSON)</button>
            <button class="btn ghost small" data-act="import-data">${M.icon.plus} استيراد نسخة</button>
            ${M.hasDemo() ? `<button class="btn danger small" data-act="clear-demo">حذف البيانات التجريبية</button>` : `<button class="btn ghost small" data-act="seed">إضافة بيانات تجريبية</button>`}
            <button class="btn danger small" data-act="reset-all">مسح كل حاجة والبدء من الأول</button>
          </div>
        </section>

        <section class="intel-card">
          <h2>عن مسار</h2>
          <div class="sub">نسخة أولى شغالة بالكامل على المتصفح.</div>
          <ul class="factlist">
            <li>الحفظ محلي في المتصفح، ومفيش حسابات أو مزامنة بين الأجهزة.</li>
            <li>مساعد المحادثة الحرة مش موصول بموديل لغوي؛ الأوضاع التلاتة أسطح منظّمة.</li>
            <li>مفيش تقويم خارجي متوصل؛ الحجز جوه مسار بس.</li>
            <li>كل توصية بتوضّح بياناتها وافتراضاتها.</li>
          </ul>
        </section>
      </div>
    `;
  };
})(window);
