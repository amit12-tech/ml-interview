/* ML Engineer interview guide: engine.
   Content files call G.chapter({...}) and G.widget(name, mount).
   Chapter spec:
     id, group ("math" | "ml" | "sys"), title, sub, main?, intro (html), html (html)
     exercises: { exId: { title, task, answer, tol?, hint?, solution } }   – placed by <div data-ex="exId"></div>
     quiz: [{ q, o: [..], a: correctIndex, why }]
     open: [{ q, a }]   – open interview questions (also used by the mock interview)
   Widgets are placed by <div data-widget="name"></div>.
   Math: \( inline \) and \[ display \] (write content with String.raw). */
(() => {
  "use strict";

  const GROUPS = [
    { id: "math", title: "חלק א׳ · חזרה על מתמטיקה" },
    { id: "ml",   title: "חלק ב׳ · Machine Learning" },
    { id: "sys",  title: "חלק ג׳ · Backend בסקייל, Kafka ו-Temporal" },
    { id: "final", title: "חלק ד׳ · System Design" },
  ];
  const CHAPTERS = [];
  const WIDGETS = {};

  // ---------- storage ----------
  const KEY = "amit-ml-interview-guide-v1";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let state = Object.assign({ quiz: {}, ex: {}, mock: {}, exam: null, theme: null }, load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function renderMath(el) {
    if (!el || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option"],
      });
    } catch {}
  }

  // ---------- theme ----------
  function applyTheme() {
    if (state.theme) document.documentElement.dataset.theme = state.theme;
    else delete document.documentElement.dataset.theme;
  }
  function isDark() {
    if (state.theme) return state.theme === "dark";
    return matchMedia("(prefers-color-scheme: dark)").matches;
  }
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  // ---------- registration ----------
  const G = {
    chapter(spec) { CHAPTERS.push(spec); },
    widget(name, mount) { WIDGETS[name] = mount; },
    cssVar, renderMath, shuffle,
  };
  window.G = G;

  // UI strings. A chapter with lang: "en" is rendered left-to-right with the English set.
  const T = {
    he: {
      chapterOf: (i, n, g) => `פרק ${i} מתוך ${n} · ${g}`,
      practice: "תרגול", openTitle: "שאלות פתוחות מראיונות",
      openIntro: `נסה לענות בקול לפני שאתה פותח. את כולן אפשר לתרגל גם ב<a href="#mock">ראיון המדומה</a>.`,
      quizTitle: (t) => `מבחן קצר: ${t}`, quizIntro: "בחר תשובה ותקבל הסבר מיד.",
      nextCh: "לפרק הבא ←", toExam: "למבחן המסכם ←", finished: "סיימת! למבחן המסכם ←", toToc: "→ לתוכן העניינים",
      prev: (t) => `→ ${t}`, next: (t) => `${t} ←`,
      solved: "· נפתר ✓", answer: "תשובה", yourAnswer: "התשובה שלך", check: "בדיקה", hint: "רמז", showSol: "הצג פתרון",
      nan: "לא הצלחתי לקרוא מספר. אפשר לכתוב 0.75, 3/4 או 75%.", ok: "נכון!", notYet: "עוד לא.", tryAgainHint: "נסה שוב, או פתח רמז.",
      right: "נכון!", wrong: "לא בדיוק.", retry: "↻ נסה שוב", widgetFail: "הסימולציה לא נטענה.",
      score: ["מושלם! אתה מוכן להמשיך.", "מצוין, הבנת את העיקר. שווה לקרוא שוב את ההסברים של מה שפספסת.", "בכיוון הנכון. עבור שוב על הפרק ונסה שוב.", "זה בסדר, זה חומר חדש. קרא שוב את הפרק ונסה שוב."],
    },
    en: {
      chapterOf: (i, n) => `Chapter ${i} of ${n} · Math review`,
      practice: "Practice", openTitle: "Interview questions",
      openIntro: `Try answering out loud before you open each one. All of them are also in the <a href="#mock">mock interview</a>.`,
      quizTitle: (t) => `Quick quiz: ${t}`, quizIntro: "Pick an answer to see the explanation right away.",
      nextCh: "Next chapter →", toExam: "Final exam →", finished: "Done! Final exam →", toToc: "← Table of contents",
      prev: (t) => `← ${t}`, next: (t) => `${t} →`,
      solved: "· Solved ✓", answer: "Answer", yourAnswer: "Your answer", check: "Check", hint: "Hint", showSol: "Show solution",
      nan: "Couldn't read a number. Try 0.75, 3/4 or 75%.", ok: "Correct!", notYet: "Not yet.", tryAgainHint: "Try again, or open the hint.",
      right: "Correct!", wrong: "Not quite.", retry: "↻ Try again", widgetFail: "The simulation failed to load.",
      score: ["Perfect! You're ready to move on.", "Great, you got the main ideas. Re-read the explanations for the ones you missed.", "Getting there. Go over the chapter once more and try again.", "That's fine, this is new material. Re-read the chapter and try again."],
    },
  };
  const L = (lang) => T[lang] || T.he;

  const chIndex = (id) => CHAPTERS.findIndex(c => c.id === id);
  const groupTitle = (g) => (GROUPS.find(x => x.id === g) || {}).title || "";

  // ---------- progress ----------
  function progress() {
    const done = CHAPTERS.filter(c => state.quiz[c.id]).length;
    const pct = CHAPTERS.length ? Math.round(done / CHAPTERS.length * 100) : 0;
    $(".progress > span").style.width = pct + "%";
    $(".progress").setAttribute("aria-valuenow", pct);
    $("#progressLabel").textContent = `${done}/${CHAPTERS.length}`;
  }

  // ---------- home ----------
  function viewHome(v) {
    const exTotal = CHAPTERS.reduce((n, c) => n + Object.keys(c.exercises || {}).length, 0);
    const exDone = Object.keys(state.ex).length;
    const openTotal = CHAPTERS.reduce((n, c) => n + (c.open || []).length, 0);
    const mockSeen = Object.keys(state.mock).length;
    const exam = state.exam;

    let toc = "";
    let n = 0;
    for (const g of GROUPS) {
      const chs = CHAPTERS.filter(c => c.group === g.id);
      if (!chs.length) continue;
      toc += `<div class="group-title">${g.title}</div><ol class="toc">`;
      toc += chs.map(c => {
        n++;
        const s = state.quiz[c.id];
        const status = s ? `✓ ${s.best}/${s.total}` : "עוד לא נבחן";
        return `<li><a href="#${c.id}">
          <span class="num">${n}</span>
          <span class="txt"><b>${c.title}${c.main ? '<span class="main-tag">חשוב לתפקיד</span>' : ""}</b><small>${c.sub}</small></span>
          <span class="status${s ? " done" : ""}">${status}</span>
        </a></li>`;
      }).join("");
      toc += `</ol>`;
    }

    v.innerHTML = `
      <section>
        <div class="hero">
          <div class="eyebrow">מדריך הכנה לראיון · מ-Full Stack ו-EE ל-ML Engineer</div>
          <h1>ML Engineer, מהיסודות ועד המערכת</h1>
          <p>חזרה על המתמטיקה שצריך, יסודות ה-ML שתמיד שואלים עליהם, ואז מה שמבדיל ML Engineer ממדען נתונים: מערכות Backend בסקייל, Kafka ו-Temporal. בכל פרק יש הסבר, סימולציות, תרגילים ומבחן.</p>
        </div>

        <div class="how">
          <div><b>📖 קוראים</b>כל פרק לוקח 15–25 דקות. המונחים באנגלית מופיעים כמו שתשמע אותם בראיון.</div>
          <div><b>🎛️ משחקים</b>סימולציות חיות: gradient descent, סף סיווג, partitions ב-Kafka ו-replay ב-Temporal.</div>
          <div><b>✏️ פותרים</b>תרגילי חישוב עם בדיקה מיידית ופתרון מלא. שאלות פתוחות עם תשובה לדוגמה.</div>
          <div><b>🎤 מתאמנים</b>ראיון מדומה עם טיימר ומבחן מסכם מכל הנושאים. ההתקדמות נשמרת בדפדפן.</div>
        </div>

        <div class="modes">
          <a class="mode" href="#mock"><span class="ico">🎤</span><span><b>ראיון מדומה</b><small>${openTotal} שאלות פתוחות · ענית על ${mockSeen}</small></span></a>
          <a class="mode" href="#exam"><span class="ico">🏁</span><span><b>מבחן מסכם</b><small>15 שאלות אקראיות מכל הפרקים${exam ? ` · שיא: ${exam.best}/${exam.total}` : ""}</small></span></a>
        </div>

        ${toc}

        <p style="color:var(--ink-soft);font-size:14px;margin-top:18px">תרגילים שפתרת: ${exDone}/${exTotal}</p>
        <button class="reset" id="resetBtn" type="button">איפוס כל ההתקדמות</button>
      </section>`;

    $("#resetBtn", v).addEventListener("click", () => {
      if (!confirm("לאפס את כל הציונים, התרגילים והראיון המדומה?")) return;
      const theme = state.theme;
      state = { quiz: {}, ex: {}, mock: {}, exam: null, theme };
      save();
      route();
    });
  }

  // ---------- chapter ----------
  function viewChapter(v, c) {
    const i = chIndex(c.id);
    const exIds = Object.keys(c.exercises || {});
    const placed = new Set([...(c.html || "").matchAll(/data-ex="([\w-]+)"/g)].map(m => m[1]));
    const loose = exIds.filter(id => !placed.has(id));

    const t = L(c.lang);
    const dirAttr = c.lang === "en" ? ' dir="ltr" lang="en"' : "";
    v.innerHTML = `
      <section class="chapter"${dirAttr}>
        <div class="chapter-head">
          <div class="eyebrow">${t.chapterOf(i + 1, CHAPTERS.length, groupTitle(c.group).split("·")[1] || "")}</div>
          <h1>${c.title}</h1>
          <p>${c.intro || c.sub}</p>
        </div>
        ${c.html || ""}
        ${loose.length ? `<h2>${t.practice}</h2>${loose.map(id => `<div data-ex="${id}"></div>`).join("")}` : ""}
        ${(c.open || []).length ? `
          <h2>${t.openTitle}</h2>
          <p style="color:var(--ink-soft);font-size:15px">${t.openIntro}</p>
          ${c.open.map(o => `<details class="qa"><summary>${o.q}</summary><div class="ans">${o.a}</div></details>`).join("")}` : ""}
        ${(c.quiz || []).length ? `
          <div class="quiz-wrap">
            <h2>${t.quizTitle(c.title)}</h2>
            <p class="quiz-intro">${t.quizIntro}</p>
            <div class="quiz"></div>
          </div>` : ""}
        <nav class="chapter-nav"></nav>
      </section>`;

    $$("[data-ex]", v).forEach(el => mountExercise(el, c));
    $$("[data-widget]", v).forEach(el => {
      const w = WIDGETS[el.dataset.widget];
      if (w) { try { w(el); } catch (e) { console.error(e); el.textContent = t.widgetFail; } }
    });
    const qbox = $(".quiz", v);
    if (qbox) renderQuiz(qbox, c.quiz, (correct, total) => {
      const prev = state.quiz[c.id];
      if (!prev || correct > prev.best) { state.quiz[c.id] = { best: correct, total }; save(); }
      progress();
    }, CHAPTERS[i + 1] ? { href: "#" + CHAPTERS[i + 1].id, label: t.nextCh } : { href: "#exam", label: t.toExam }, false, c.lang);

    const prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1];
    $(".chapter-nav", v).innerHTML =
      // Neighbour titles stay in their own language, except in English chapters, which use generic labels.
      (prev ? `<a class="btn ghost" href="#${prev.id}">${c.lang === "en" && prev.lang !== "en" ? t.prev("Previous chapter") : t.prev(prev.title)}</a>` : `<a class="btn ghost" href="#home">${t.toToc}</a>`) +
      (next ? `<a class="btn primary" href="#${next.id}">${c.lang === "en" && next.lang !== "en" ? t.nextCh : t.next(next.title)}</a>` : `<a class="btn primary" href="#exam">${t.finished}</a>`);
  }

  // ---------- exercises ----------
  function parseNum(raw) {
    let s = String(raw).trim().replace(/,/g, "").replace(/[−–]/g, "-").replace(/×/g, "*").replace(/\^/g, "**")
      .replace(/[$₪€]/g, "").replace(/\s*([A-Za-z]{1,8}(\/s)?|[\u0590-\u05FF"'׳״]+)\s*$/, "").trim();
    if (!s) return NaN;
    let pct = false;
    if (s.endsWith("%")) { pct = true; s = s.slice(0, -1); }
    if (!/^[\d\s.+\-*/()eE]+$/.test(s)) return NaN;
    let x;
    try { x = Function(`"use strict";return (${s});`)(); } catch { return NaN; }
    if (typeof x !== "number" || !isFinite(x)) return NaN;
    return pct ? x / 100 : x;
  }

  function mountExercise(el, c) {
    const id = el.dataset.ex;
    const ex = (c.exercises || {})[id];
    if (!ex) return;
    const key = c.id + "." + id;
    const answers = Array.isArray(ex.answer) ? ex.answer : [ex.answer];
    const tol = ex.tol ?? 0.01;
    const t = L(c.lang);
    el.className = "ex";
    el.innerHTML = `
      <h3>${ex.title} ${state.ex[key] ? `<span class="done-tag">${t.solved}</span>` : ""}</h3>
      <div class="task">${ex.task}</div>
      <div class="row">
        <input type="text" inputmode="decimal" autocomplete="off" aria-label="${t.yourAnswer}" placeholder="${ex.placeholder || t.answer}">
        <button type="button" class="btn primary small chk">${t.check}</button>
        ${ex.hint ? `<button type="button" class="btn ghost small hnt">${t.hint}</button>` : ""}
        <button type="button" class="btn ghost small shw">${t.showSol}</button>
      </div>
      <div class="fb" hidden aria-live="polite"></div>
      ${ex.hint ? `<div class="sol hint" hidden><b>${t.hint}:</b> ${ex.hint}</div>` : ""}
      <div class="sol full" hidden>${ex.solution}</div>`;
    const inp = $("input", el), fb = $(".fb", el);
    const check = () => {
      const x = parseNum(inp.value);
      fb.hidden = false;
      inp.classList.remove("okk", "badd");
      if (isNaN(x)) { fb.className = "fb bad"; fb.textContent = t.nan; return; }
      const ok = answers.some(a => Math.abs(x - a) <= tol * Math.max(1, Math.abs(a)));
      inp.classList.add(ok ? "okk" : "badd");
      fb.className = "fb " + (ok ? "ok" : "bad");
      fb.innerHTML = ok ? `<b>${t.ok}</b> ` + (ex.okNote || "") : `<b>${t.notYet}</b> ` + (ex.badNote || t.tryAgainHint);
      renderMath(fb);
      if (ok && !state.ex[key]) { state.ex[key] = 1; save(); $("h3", el).insertAdjacentHTML("beforeend", ` <span class="done-tag">${t.solved}</span>`); }
    };
    $(".chk", el).addEventListener("click", check);
    inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    const h = $(".hnt", el);
    if (h) h.addEventListener("click", () => { $(".hint", el).hidden = false; });
    $(".shw", el).addEventListener("click", () => { $(".full", el).hidden = false; });
  }

  // ---------- quiz ----------
  function renderQuiz(box, qs, onFinish, nextLink, showSrc, lang) {
    const t = L(lang);
    let answered = 0, correct = 0;
    box.innerHTML = "";
    qs.forEach((item, qi) => {
      const card = document.createElement("div");
      card.className = "q";
      if (item.lang === "en") { card.dir = "ltr"; card.lang = "en"; }
      const fs = document.createElement("fieldset");
      const lg = document.createElement("legend");
      lg.innerHTML = `<span class="qn">${qi + 1}.</span>${item.q}${showSrc && item.src ? `<span class="src">${item.src}</span>` : ""}`;
      const opts = document.createElement("div");
      opts.className = "opts";
      const why = document.createElement("div");
      why.className = "why";
      why.hidden = true;
      why.setAttribute("aria-live", "polite");
      item.o.forEach((text, oi) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.innerHTML = text;
        b.addEventListener("click", () => {
          $$(".opt", opts).forEach((x, xi) => {
            x.disabled = true;
            if (xi === item.a) x.classList.add("right");
            else if (xi === oi) x.classList.add("wrong");
            else x.classList.add("dim");
          });
          const ok = oi === item.a;
          if (ok) correct++;
          answered++;
          why.className = "why " + (ok ? "ok" : "bad");
          const ti = L(item.lang || lang);
          why.innerHTML = `<b>${ok ? ti.right : ti.wrong}</b> ${item.why}`;
          why.hidden = false;
          renderMath(why);
          if (answered === qs.length) finish();
        });
        opts.append(b);
      });
      fs.append(lg, opts, why);
      card.append(fs);
      box.append(card);
    });
    renderMath(box);

    function finish() {
      onFinish(correct, qs.length);
      const ratio = correct / qs.length;
      const msg = t.score[ratio === 1 ? 0 : ratio >= 0.7 ? 1 : ratio >= 0.5 ? 2 : 3];
      const res = document.createElement("div");
      res.className = "result";
      res.setAttribute("role", "status");
      res.innerHTML = `<div class="score">${correct}/${qs.length}</div><p>${msg}</p>
        <div class="btn-row">
          <button type="button" class="btn ghost retry">${t.retry}</button>
          <a class="btn primary" href="${nextLink.href}">${nextLink.label}</a>
        </div>`;
      $(".retry", res).addEventListener("click", () => {
        renderQuiz(box, nextLink.reshuffle ? nextLink.reshuffle() : qs, onFinish, nextLink, showSrc, lang);
        box.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      box.append(res);
      res.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  // ---------- final exam ----------
  function examQuestions() {
    const all = [];
    CHAPTERS.forEach(c => (c.quiz || []).forEach(q => all.push(Object.assign({ src: c.title, lang: c.lang }, q))));
    return shuffle(all).slice(0, 15);
  }
  function viewExam(v) {
    v.innerHTML = `
      <section class="chapter">
        <div class="chapter-head">
          <div class="eyebrow">מבחן מסכם</div>
          <h1>15 שאלות מכל הנושאים</h1>
          <p>השאלות נבחרות באקראי מכל המבחנים. בכל ניסיון תקבל סט אחר. מעל 12 נכונות זה סימן טוב שאתה מוכן.</p>
        </div>
        <div class="quiz"></div>
        <nav class="chapter-nav"><a class="btn ghost" href="#home">→ לתוכן העניינים</a><a class="btn primary" href="#mock">לראיון המדומה ←</a></nav>
      </section>`;
    renderQuiz($(".quiz", v), examQuestions(), (correct, total) => {
      if (!state.exam || correct > state.exam.best) { state.exam = { best: correct, total }; save(); }
    }, { href: "#mock", label: "לראיון המדומה ←", reshuffle: examQuestions }, true);
  }

  // ---------- mock interview ----------
  let mockFilter = "all", mockCur = null, mockTimer = null;
  function openPool() {
    const all = [];
    CHAPTERS.forEach(c => (c.open || []).forEach((o, i) => {
      if (mockFilter === "all" || mockFilter === c.group) all.push({ key: `${c.id}#${i}`, src: c.title, lang: c.lang, ...o });
    }));
    return all;
  }
  function pickMock() {
    const pool = openPool();
    if (!pool.length) return null;
    // Prefer questions not seen yet, then ones graded "no", then "partial".
    const rank = (k) => ({ undefined: 0, bad: 1, part: 2, good: 3 })[state.mock[k]];
    const best = Math.min(...pool.map(p => rank(p.key)));
    const cands = pool.filter(p => rank(p.key) === best && (!mockCur || p.key !== mockCur.key || pool.length === 1));
    return (cands.length ? cands : pool)[Math.floor(Math.random() * (cands.length || pool.length))];
  }
  function viewMock(v) {
    const chips = [{ id: "all", t: "הכול" }, ...GROUPS.map(g => ({ id: g.id, t: g.title.split("·")[1].trim() }))];
    v.innerHTML = `
      <section class="chapter">
        <div class="chapter-head">
          <div class="eyebrow">ראיון מדומה</div>
          <h1>ענה בקול, ואז השווה</h1>
          <p>כל שאלה כאן נשאלת בראיונות אמיתיים. ענה בקול כאילו המראיין מולך (2–3 דקות), אפשר לרשום נקודות, ואז פתח את התשובה לדוגמה ודרג את עצמך. השאלות שלא ידעת יחזרו מוקדם יותר.</p>
        </div>
        <div class="filters" role="group" aria-label="סינון לפי נושא">
          ${chips.map(c => `<button type="button" class="chip" data-f="${c.id}" aria-pressed="${c.id === mockFilter}">${c.t}</button>`).join("")}
        </div>
        <div class="mock-card" id="mockCard"></div>
        <div class="tally" id="tally"></div>
        <nav class="chapter-nav"><a class="btn ghost" href="#home">→ לתוכן העניינים</a><a class="btn primary" href="#exam">למבחן המסכם ←</a></nav>
      </section>`;
    $$(".chip", v).forEach(b => b.addEventListener("click", () => {
      mockFilter = b.dataset.f;
      $$(".chip", v).forEach(x => x.setAttribute("aria-pressed", x === b));
      mockCur = null;
      showMock();
    }));
    showMock();
  }
  function tally() {
    const pool = openPool();
    const cnt = { good: 0, part: 0, bad: 0 };
    pool.forEach(p => { const g = state.mock[p.key]; if (g) cnt[g]++; });
    const el = $("#tally");
    if (el) el.innerHTML = `<span>✅ ידעתי: ${cnt.good}</span><span>🟡 חלקית: ${cnt.part}</span><span>❌ לא ידעתי: ${cnt.bad}</span><span>⬜ עוד לא נשאלו: ${pool.length - cnt.good - cnt.part - cnt.bad}</span>`;
  }
  function showMock() {
    clearInterval(mockTimer);
    const card = $("#mockCard");
    mockCur = pickMock();
    if (!mockCur) { card.innerHTML = "<p>אין שאלות בקטגוריה הזו.</p>"; return; }
    const t0 = Date.now();
    card.innerHTML = `
      <div class="src">${mockCur.src}</div>
      <div class="qtext"${mockCur.lang === "en" ? ' dir="ltr" lang="en"' : ""}>${mockCur.q}</div>
      <textarea placeholder="נקודות לתשובה (לא חובה)…" aria-label="נקודות לתשובה"></textarea>
      <div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap">
        <span class="timer" aria-live="off">00:00</span>
        <div class="btn-row start">
          <button type="button" class="btn ghost small skip">דלג</button>
          <button type="button" class="btn primary small reveal">הצג תשובה לדוגמה</button>
        </div>
      </div>
      <div class="model" hidden>
        <h3 style="margin-bottom:6px">תשובה לדוגמה</h3>
        <div class="body"${mockCur.lang === "en" ? ' dir="ltr" lang="en"' : ""}>${mockCur.a}</div>
        <p style="margin-top:12px;font-weight:700">איך הלך לך?</p>
        <div class="btn-row start">
          <button type="button" class="btn okb small" data-g="good">✅ ידעתי</button>
          <button type="button" class="btn ghost small" data-g="part">🟡 חלקית</button>
          <button type="button" class="btn badb small" data-g="bad">❌ לא ידעתי</button>
        </div>
      </div>`;
    const timer = $(".timer", card);
    mockTimer = setInterval(() => {
      if (!document.body.contains(timer)) { clearInterval(mockTimer); return; }
      const s = Math.floor((Date.now() - t0) / 1000);
      timer.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
      timer.style.color = s > 180 ? "var(--bad)" : "";
    }, 1000);
    $(".reveal", card).addEventListener("click", () => { $(".model", card).hidden = false; clearInterval(mockTimer); $(".reveal", card).hidden = true; });
    $(".skip", card).addEventListener("click", showMock);
    $$("[data-g]", card).forEach(b => b.addEventListener("click", () => {
      state.mock[mockCur.key] = b.dataset.g; save(); showMock();
    }));
    renderMath(card);
    tally();
  }

  // ---------- routing ----------
  function route() {
    const v = $("#view");
    const id = location.hash.slice(1);
    const c = CHAPTERS.find(x => x.id === id);
    clearInterval(mockTimer);
    if (c) { viewChapter(v, c); document.title = `${c.title} · ML Engineer`; }
    else if (id === "mock") { viewMock(v); document.title = "ראיון מדומה · ML Engineer"; }
    else if (id === "exam") { viewExam(v); document.title = "מבחן מסכם · ML Engineer"; }
    else { viewHome(v); document.title = "ML Engineer · הכנה לראיון"; }
    renderMath(v);
    progress();
    window.scrollTo(0, 0);
  }

  // ---------- self test (run G.selfTest() in the console) ----------
  G.selfTest = () => {
    const errs = [];
    const pos = [0, 0, 0, 0];
    CHAPTERS.forEach(c => {
      (c.quiz || []).forEach((q, i) => {
        if (!(q.a >= 0 && q.a < q.o.length)) errs.push(`${c.id} quiz ${i}: answer index out of range`);
        else pos[q.a]++;
        const lens = q.o.map(s => s.replace(/<[^>]+>/g, "").length);
        if (q.o.length > 2 && lens[q.a] === Math.max(...lens) && lens[q.a] > 1.6 * [...lens].sort((x, y) => y - x)[1]) errs.push(`${c.id} quiz ${i}: correct answer is by far the longest`);
      });
      Object.entries(c.exercises || {}).forEach(([k, e]) => {
        const a = Array.isArray(e.answer) ? e.answer : [e.answer];
        if (!a.every(x => typeof x === "number" && isFinite(x))) errs.push(`${c.id}.${k}: bad answer`);
        if (!(c.html || "").includes(`data-ex="${k}"`)) errs.push(`${c.id}.${k}: not placed in html (will be appended)`);
      });
      [...(c.html || "").matchAll(/data-widget="([\w-]+)"/g)].forEach(m => { if (!WIDGETS[m[1]]) errs.push(`${c.id}: missing widget ${m[1]}`); });
      (c.open || []).forEach((o, i) => { if (!o.q || !o.a) errs.push(`${c.id} open ${i}: empty`); });
      // Catch LaTeX escapes eaten by a non-raw template literal (\t, \b, \f, \v, or a dropped backslash).
      const strs = [];
      const collect = (x) => { if (typeof x === "string") strs.push(x); else if (x && typeof x === "object") Object.values(x).forEach(collect); };
      collect(c);
      if (c.lang === "en") strs.forEach(s => { if (/[\u0590-\u05FF]/.test(s)) errs.push(`${c.id}: Hebrew text in an English chapter: "${s.replace(/\s+/g, " ").match(/.{0,30}[\u0590-\u05FF]+.{0,10}/)[0]}"`); });
      strs.forEach(s => {
        if (/[\t\f\v\b]/.test(s)) errs.push(`${c.id}: control character in "${s.slice(0, 40)}…" (missing String.raw?)`);
        const m = s.match(/(?:^|[^\\a-zA-Z])(frac|sqrt|cdot|sum|nabla|theta|sigma|mathbb|partial|log)\{/);
        if (m && /\\\(|\\\[/.test(s)) errs.push(`${c.id}: "${m[1]}{" without backslash in "${s.slice(0, 40)}…"`);
      });
    });
    const ids = CHAPTERS.map(c => c.id);
    if (new Set(ids).size !== ids.length) errs.push("duplicate chapter ids");
    console.log("answer positions:", pos, "chapters:", CHAPTERS.length);
    console.log(errs.length ? errs : "selfTest OK");
    return errs;
  };

  // ---------- boot ----------
  function start() {
    applyTheme();
    $("#themeBtn").addEventListener("click", () => {
      state.theme = isDark() ? "light" : "dark";
      save(); applyTheme();
      window.dispatchEvent(new Event("themechange"));
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => window.dispatchEvent(new Event("themechange")));
    window.addEventListener("hashchange", route);
    route();
  }
  G.start = () => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  };
})();
