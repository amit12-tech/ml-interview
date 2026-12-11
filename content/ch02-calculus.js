/* Chapter 2: Calculus & optimization */
G.chapter({
  id: "calculus",
  group: "math",
  title: "חדו״א ואופטימיזציה",
  sub: "נגזרות, גרדיאנט, כלל השרשרת, Gradient Descent, Adam ו-convexity",
  intro: String.raw`"אימון מודל" זה שם יפה ל"מציאת המינימום של פונקציה". הפרק הזה מסביר איך מוצאים אותו כשיש מיליארד משתנים, ולמה זה לפעמים נכשל.`,
  html: String.raw`
  <h2>נגזרת וגרדיאנט</h2>
  <div class="concept">
    <h3>נגזרת <span class="en">· Derivative</span></h3>
    <p>\(f'(x)\) אומרת כמה \(f\) משתנה כשמזיזים את \(x\) קצת: השיפוע. במינימום (או מקסימום) השיפוע אפס.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>פונקציה</th><th>נגזרת</th><th>איפה תפגוש אותה</th></tr></thead>
      <tbody>
        <tr><td>\(x^n\)</td><td>\(n x^{n-1}\)</td><td>MSE</td></tr>
        <tr><td>\(e^x\)</td><td>\(e^x\)</td><td>softmax</td></tr>
        <tr><td>\(\ln x\)</td><td>\(1/x\)</td><td>log-loss, cross-entropy</td></tr>
        <tr><td>\(\sigma(x) = \frac{1}{1+e^{-x}}\)</td><td>\(\sigma(x)(1-\sigma(x))\)</td><td>logistic regression, gates ב-LSTM</td></tr>
        <tr><td>\(\tanh x\)</td><td>\(1 - \tanh^2 x\)</td><td>RNN</td></tr>
        <tr><td>\(\mathrm{ReLU}(x) = \max(0,x)\)</td><td>\(1\) אם \(x>0\), אחרת \(0\)</td><td>כמעט כל רשת עמוקה</td></tr>
      </tbody>
    </table></div>
    <div class="note interview"><b>בראיון:</b> הנגזרת של sigmoid היא לכל היותר \(0.25\) (ב-\(x=0\)). מכפילים 20 כאלה בשכבות עמוקות ומקבלים \(0.25^{20}\approx 10^{-12}\). זה ה-<b>vanishing gradient</b>, והסיבה ש-ReLU החליף את sigmoid בשכבות הנסתרות.</div>
  </div>

  <div class="concept">
    <h3>גרדיאנט <span class="en">· Gradient</span></h3>
    <p>כשיש הרבה משתנים, לוקחים נגזרת חלקית לפי כל אחד ומסדרים בווקטור:</p>
    <div class="math">\[ \nabla f(w) = \left( \frac{\partial f}{\partial w_1}, \dots, \frac{\partial f}{\partial w_d} \right) \]</div>
    <p>הגרדיאנט מצביע לכיוון <b>העלייה החדה ביותר</b>. לכן כדי לרדת הולכים נגדו. הוא ניצב לקווי הגובה של הפונקציה.</p>
    <div class="note analogy"><b>אנלוגיה:</b> אתה על הר בערפל ורואה רק את השיפוע מתחת לרגליים. צעד קטן במורד, בודק שוב, עוד צעד. זה gradient descent.</div>
  </div>

  <h2>כלל השרשרת: הבסיס של Backprop</h2>
  <div class="concept">
    <div class="math">\[ \frac{d}{dx} f(g(x)) = f'(g(x))\cdot g'(x) \qquad \frac{\partial L}{\partial w} = \frac{\partial L}{\partial \hat y}\cdot\frac{\partial \hat y}{\partial z}\cdot\frac{\partial z}{\partial w} \]</div>
    <p>רשת נוירונים היא הרכבה של הרבה פונקציות. <b>Backpropagation</b> הוא פשוט כלל השרשרת שמחושב מהסוף להתחלה, תוך שמירת תוצאות ביניים מה-forward pass כדי לא לחשב פעמיים (dynamic programming).</p>
    <h4>הדוגמה שכדאי לדעת לגזור בעל פה</h4>
    <p>Logistic regression: \(z = w\cdot x + b\), \(\hat y = \sigma(z)\), \(L = -[y\ln\hat y + (1-y)\ln(1-\hat y)]\).</p>
    <div class="math">\[ \frac{\partial L}{\partial z} = \hat y - y \quad\Rightarrow\quad \frac{\partial L}{\partial w} = (\hat y - y)\,x \]</div>
    <p>התוצאה יפה ופשוטה: "השגיאה כפול הקלט". אותו דבר בדיוק יוצא ל-softmax עם cross-entropy: \(\partial L/\partial z = p - y\).</p>
    <div class="note ee"><b>מהתואר בחשמל:</b> זה כמו חישוב רגישות בגרף זרימת אותות. Autograd ב-PyTorch בונה את הגרף בזמן ה-forward, ו-<code>.backward()</code> עובר עליו הפוך.</div>
  </div>

  <div data-ex="chain"></div>
  <div data-ex="sig"></div>

  <h2>Gradient Descent</h2>
  <div class="concept">
    <div class="math">\[ w_{t+1} = w_t - \eta\,\nabla L(w_t) \]</div>
    <p>\(\eta\) הוא ה-<b>learning rate</b>, ההיפר-פרמטר הכי חשוב באימון.</p>
    <ul class="tight">
      <li><b>קטן מדי</b>: מתכנס, אבל לאט מאוד, ועלול להיתקע.</li>
      <li><b>גדול מדי</b>: קופץ מצד לצד (oscillation), ואם גדול עוד יותר, מתבדר (ה-loss הופך ל-NaN).</li>
      <li>לפונקציה ריבועית \(\frac{a}{2}w^2\) הצעד יציב רק אם \(\eta < 2/a\). בכמה מימדים, ה-\(a\) הגדול (העקמומיות החדה ביותר) קובע את התקרה, והקטן קובע כמה לאט נתקדם. היחס ביניהם הוא <b>condition number</b>, ולכן נרמול features מאיץ אימון.</li>
    </ul>
  </div>

  <div data-widget="gd"></div>
  <div data-ex="step"></div>
  <div data-ex="maxlr"></div>

  <div class="concept">
    <h3>Batch, Mini-batch ו-SGD</h3>
    <div class="table-wrap"><table>
      <thead><tr><th>שיטה</th><th>גרדיאנט מחושב על</th><th>יתרון</th><th>חיסרון</th></tr></thead>
      <tbody>
        <tr><td><b>Batch GD</b></td><td>כל הנתונים</td><td>כיוון מדויק</td><td>איטי, לא נכנס לזיכרון</td></tr>
        <tr><td><b>SGD</b></td><td>דוגמה אחת</td><td>זול, הרעש עוזר לצאת ממינימום מקומי</td><td>רועש מאוד, לא מנצל GPU</td></tr>
        <tr><td><b>Mini-batch</b></td><td>32–4096 דוגמאות</td><td>האיזון: מקבילי על GPU, רעש סביר</td><td>עוד היפר-פרמטר</td></tr>
      </tbody>
    </table></div>
    <p><b>Epoch</b> = מעבר אחד על כל הנתונים. עם 1M דוגמאות ו-batch של 1000, epoch = 1000 צעדים.</p>
  </div>

  <div class="concept">
    <h3>Optimizers מודרניים</h3>
    <ul class="tight">
      <li><b>Momentum</b>: ממוצע נע של הגרדיאנטים. כמו כדור שמתגלגל: מחליק על רעש ומאיץ בעמקים ארוכים.</li>
      <li><b>RMSProp</b>: מחלק כל רכיב בשורש ממוצע הריבועים שלו, כך שלכל פרמטר learning rate משלו.</li>
      <li><b>Adam</b> = Momentum + RMSProp + bias correction. ברירת המחדל כמעט בכל מקום. <b>AdamW</b> מפריד את ה-weight decay מהעדכון, והוא הסטנדרט לאימון Transformers.</li>
      <li><b>LR schedule</b>: warmup בהתחלה (כדי שהסטטיסטיקות של Adam יתייצבו), ואז decay (cosine או linear).</li>
    </ul>
    <div class="math">\[ m_t = \beta_1 m_{t-1} + (1-\beta_1)g_t \qquad v_t = \beta_2 v_{t-1} + (1-\beta_2)g_t^2 \qquad w \leftarrow w - \eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon} \]</div>
  </div>

  <h2>Convexity ומה קורה ברשתות עמוקות</h2>
  <div class="concept">
    <p>פונקציה <b>קמורה</b> (convex) היא "קערה": כל מינימום מקומי הוא גלובלי. Linear regression עם MSE ו-logistic regression הן קמורות, ולכן GD מוצא את הפתרון הטוב ביותר.</p>
    <p>רשתות נוירונים <b>לא קמורות</b>. בפועל, במימדים גבוהים הבעיה העיקרית היא לא מינימום מקומי אלא <b>נקודות אוכף</b> (saddle points) ואזורים שטוחים. Momentum ו-SGD רועש עוזרים לעבור אותם. ומינימום "רחב" נוטה להכליל טוב יותר ממינימום "חד".</p>
    <div class="note interview"><b>בראיון:</b> "ה-loss יורד ואז קופץ ל-NaN. מה תבדוק?" learning rate גבוה מדי; exploding gradients (פתרון: gradient clipping); חלוקה באפס או \(\log 0\) (הוסף \(\epsilon\), השתמש ב-<code>log_softmax</code>); נתונים לא מנורמלים או עם ערכים חריגים; overflow ב-fp16 (loss scaling או bf16).</div>
  </div>
  `,
  exercises: {
    chain: {
      title: "כלל השרשרת",
      task: String.raw`<p>\(f(x) = (3x+1)^2\). מה \(f'(1)\)?</p>`,
      answer: 24, tol: 0,
      hint: String.raw`<p>הפונקציה החיצונית \(u^2\) והפנימית \(3x+1\).</p>`,
      solution: String.raw`<p>\(f'(x) = 2(3x+1)\cdot 3\). ב-\(x=1\): \(2\cdot4\cdot3 = 24\).</p>`,
    },
    sig: {
      title: "הנגזרת של sigmoid",
      task: String.raw`<p>\(\sigma(0) = 0.5\). מה הערך של \(\sigma'(0)\)?</p>`,
      answer: 0.25, tol: 0.001,
      solution: String.raw`<p>\(\sigma'(x) = \sigma(x)(1-\sigma(x)) = 0.5\cdot0.5 = 0.25\). זה המקסימום של הנגזרת, ולכן שרשרת של sigmoid-ים מכווצת גרדיאנטים לפחות פי 4 בכל שכבה.</p>`,
    },
    step: {
      title: "צעד אחד של GD",
      task: String.raw`<p>\(L(w) = (w-3)^2\), מתחילים ב-\(w_0 = 0\) עם \(\eta = 0.1\). מה \(w_1\)?</p>`,
      answer: 0.6, tol: 0.001,
      hint: String.raw`<p>\(L'(w) = 2(w-3)\). הצב ב-\(w_0\) ואז \(w_1 = w_0 - \eta L'(w_0)\).</p>`,
      solution: String.raw`<p>\(L'(0) = -6\). \(w_1 = 0 - 0.1\cdot(-6) = 0.6\). התקדמנו לכיוון המינימום ב-3. בכל צעד המרחק מהמינימום מוכפל ב-\(1 - 2\eta = 0.8\).</p>`,
    },
    maxlr: {
      title: "ה-learning rate המקסימלי",
      task: String.raw`<p>\(L(w) = 2w^2\). מעל איזה \(\eta\) ה-GD מתבדר?</p>`,
      answer: 0.5, tol: 0.001,
      hint: String.raw`<p>\(w_{t+1} = w_t - \eta\cdot 4w_t = (1-4\eta)w_t\). מתי \(|1-4\eta| > 1\)?</p>`,
      solution: String.raw`<p>\(|1-4\eta| < 1 \iff 0 < \eta < 0.5\). כלומר \(\eta < 2/a\) עם \(a = L'' = 4\). ב-\(\eta = 0.25\) מגיעים למינימום בצעד אחד; בין 0.25 ל-0.5 יש תנודות שדועכות.</p>`,
    },
  },
  quiz: [
    { q: "לאיזה כיוון מצביע הגרדיאנט?",
      o: ["לכיוון המינימום הקרוב", "לכיוון העלייה החדה ביותר", "במקביל לקווי הגובה", "לכיוון הראשית"], a: 1,
      why: "הגרדיאנט מצביע לעלייה החדה ביותר וניצב לקווי הגובה. לכן GD זז נגדו." },
    { q: "ה-loss קופץ מעלה ומטה ולא יורד. מה הצעד הראשון?",
      o: ["להגדיל את ה-learning rate", "להוסיף עוד שכבות", "להקטין את ה-learning rate", "להגדיל את ה-dropout"], a: 2,
      why: "תנודות הן הסימן הקלאסי ל-learning rate גדול מדי: כל צעד חוצה את העמק לצד השני." },
    { q: String.raw`מה הגרדיאנט של cross-entropy עם softmax לפי ה-logits \(z\)?`,
      o: [String.raw`\(p - y\)`, String.raw`\(y\log p\)`, String.raw`\(p(1-p)\)`, String.raw`\(e^z\)`], a: 0,
      why: "התחזית פחות האמת. הפשטות הזו היא חלק מהסיבה שמשלבים softmax ו-cross-entropy בפונקציה אחת." },
    { q: "למה ReLU החליף את sigmoid בשכבות נסתרות?",
      o: ["כי הפלט שלו הוא הסתברות, וזה נוח ל-loss", "כי הוא גזיר וחלק בכל נקודה, כולל באפס", "כי הוא חסום, ולכן האקטיבציות לא מתפוצצות", "כי הנגזרת שלו 1 בצד החיובי, אז הגרדיאנט לא דועך"], a: 3,
      why: String.raw`הנגזרת של sigmoid היא לכל היותר 0.25 ומכווצת את הגרדיאנט בכל שכבה. ReLU מעביר אותו כמו שהוא (ולמעשה אינו גזיר ב-0).` },
    { q: "מה היתרון של mini-batch על פני batch GD מלא?",
      o: ["הגרדיאנט שלו מדויק יותר, ולכן מגיע למינימום הגלובלי", "צעדים זולים ומקביליים על GPU, והרעש עוזר לצאת מאזורים שטוחים", "הוא לא צריך learning rate, הצעד נקבע לפי גודל ה-batch", "הוא עובר על כל הנתונים בכל צעד, ולכן לא צריך epochs"], a: 1,
      why: "גרדיאנט על batch הוא אומדן רועש אך חסר הטיה של הגרדיאנט המלא, בעלות קטנה בהרבה." },
    { q: "מה Adam מוסיף על פני SGD רגיל?",
      o: ["ממוצע נע של הגרדיאנט ושל ריבועו, וקצב למידה לכל פרמטר", "חישוב Hessian מלא כדי לקחת צעד ניוטון מדויק", "רגולריזציית L1 מובנית שמאפסת משקלים לא חשובים", "חיפוש אקראי של משקלים, בלי צורך בגרדיאנטים"], a: 0,
      why: "Momentum (מומנט ראשון) ו-RMSProp (מומנט שני), עם תיקון הטיה. Hessian מלא יקר מדי לרשתות גדולות." },
  ],
  open: [
    { q: "הסבר את Backpropagation למישהו שמכיר רק חדו״א בסיסי.",
      a: String.raw`<p>רשת היא שרשרת של פונקציות: קלט → שכבה → אקטיבציה → … → loss. רוצים לדעת איך כל משקל משפיע על ה-loss.</p>
      <p><b>Forward:</b> מחשבים את הפלט ושומרים את כל ערכי הביניים. <b>Backward:</b> מתחילים מ-\(\partial L/\partial L = 1\) והולכים אחורה. בכל צומת מכפילים את הגרדיאנט שהגיע מלמעלה בנגזרת המקומית (כלל השרשרת), ומעבירים הלאה. כך מקבלים את כל הגרדיאנטים במעבר אחד, בעלות דומה ל-forward.</p>
      <p>אחר כך ה-optimizer מעדכן: \(w \leftarrow w - \eta\nabla L\).</p>` },
    { q: "האימון מתכנס לאט מאוד. מה היית בודק ומשנה?",
      a: String.raw`<ul class="tight"><li><b>נרמול:</b> features בסקאלות שונות יוצרים condition number גבוה. StandardScaler, ו-BatchNorm/LayerNorm ברשת.</li>
      <li><b>Learning rate:</b> LR range test (מעלים בהדרגה ומסתכלים איפה ה-loss יורד הכי מהר), warmup ו-schedule.</li>
      <li><b>Optimizer:</b> Adam במקום SGD רגיל, או momentum.</li>
      <li><b>אתחול:</b> He init ל-ReLU, Xavier ל-tanh.</li>
      <li><b>גרדיאנטים:</b> להסתכל על הנורמה שלהם לפי שכבה. אפס = מתים (dead ReLU, vanishing); ענקיים = clipping.</li>
      <li><b>באג:</b> לנסות overfit על batch אחד. אם אי אפשר להגיע ל-loss אפסי על 10 דוגמאות, יש באג בקוד, לא בהיפר-פרמטרים.</li></ul>` },
    { q: "מה ההבדל בין convex ל-non-convex, ולמה זה משנה?",
      a: String.raw`<p>בפונקציה קמורה כל מינימום מקומי הוא גלובלי, ולכן GD עם LR מתאים מתכנס לפתרון האופטימלי ואין תלות באתחול. Linear/logistic regression ו-SVM קמורות.</p>
      <p>רשתות עמוקות לא קמורות: התוצאה תלויה באתחול, ב-seed ובסדר הנתונים. מעשית, המינימומים שמגיעים אליהם טובים בערך באותה מידה, והאתגר הוא אזורים שטוחים ונקודות אוכף. זו גם הסיבה לבדוק תוצאות עם כמה seeds.</p>` },
  ],
});

/* ---------- widget: gradient descent on an elongated bowl ---------- */
G.widget("gd", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Gradient Descent חי</h3>
    <div class="sub">הפונקציה: \(L(x,y) = \tfrac12(a x^2 + y^2)\), קערה מוארכת. המינימום במרכז. שחק עם ה-learning rate, ה-momentum וה"עקמומיות" \(a\).</div>
    <svg viewBox="0 0 400 260" role="img" aria-label="מסלול gradient descent על קווי גובה"></svg>
    <div class="ctrl">
      <label>learning rate \(\eta\) <input type="range" min="0.02" max="1.2" step="0.01" value="0.3" data-k="lr"><output></output></label>
      <label>momentum \(\beta\) <input type="range" min="0" max="0.95" step="0.05" value="0" data-k="mom"><output></output></label>
      <label>עקמומיות \(a\) <input type="range" min="1" max="10" step="0.5" value="4" data-k="a"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="steps"></b><small>צעדים עד התכנסות</small></div>
      <div class="stat"><b data-s="loss"></b><small>loss אחרי 40 צעדים</small></div>
      <div class="stat"><b data-s="max"></b><small>\(\eta\) מקסימלי יציב \(=2/a\)</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const svg = el.querySelector("svg");
  const ins = [...el.querySelectorAll("input")];
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  function draw() {
    const [lr, mom, a] = ins.map(i => +i.value);
    ins.forEach(i => i.nextElementSibling.textContent = (+i.value).toFixed(2));
    const S = 40, cx = 200, cy = 130;
    const P = (x, y) => [cx + x * S, cy - y * S];
    let h = "";
    for (const lv of [0.25, 1, 2.5, 5, 9, 15]) {
      const rx = Math.sqrt(2 * lv / a) * S, ry = Math.sqrt(2 * lv) * S;
      h += `<ellipse cx="${cx}" cy="${cy}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" class="d-line" opacity=".35"/>`;
    }
    let x = -4.2, y = 2.6, vx = 0, vy = 0;
    const L = (x, y) => 0.5 * (a * x * x + y * y);
    const pts = [[x, y]];
    let conv = null, diverged = false;
    for (let t = 1; t <= 200; t++) {
      vx = mom * vx - lr * a * x; vy = mom * vy - lr * y;
      x += vx; y += vy;
      if (!isFinite(x) || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) { diverged = true; break; }
      if (t <= 40) pts.push([x, y]);
      if (conv === null && L(x, y) < 1e-3) conv = t;
    }
    const clip = (v, m) => Math.max(-m, Math.min(m, v));
    const path = pts.map(([px, py]) => P(clip(px, 6), clip(py, 4))).map(([u, v]) => `${u.toFixed(1)},${v.toFixed(1)}`).join(" ");
    h += `<polyline points="${path}" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
    h += pts.map(([px, py], i) => { const [u, v] = P(clip(px, 6), clip(py, 4)); return `<circle cx="${u.toFixed(1)}" cy="${v.toFixed(1)}" r="${i === 0 ? 5 : 2.8}" fill="${i === 0 ? "var(--warm)" : "var(--accent)"}"/>`; }).join("");
    h += `<circle cx="${cx}" cy="${cy}" r="4" fill="var(--ok)"/>`;
    svg.innerHTML = h;
    const lf = pts.length > 40 ? L(...pts[40]) : NaN;
    q("steps").textContent = diverged ? "∞" : conv ?? ">200";
    q("loss").textContent = diverged ? "NaN" : lf < 1e-4 ? "≈0" : lf.toFixed(3);
    q("max").textContent = (2 / a).toFixed(2);
    let msg;
    if (diverged) msg = "💥 התבדרות: הצעד בכיוון x גדול מדי וכל צעד מרחיק יותר. זה ה-loss שהופך ל-NaN.";
    else if (lr * a > 1.05 && mom < 0.3) msg = "↔️ תנודות בכיוון החד (x): הצעד חוצה את העמק. עוד קצת ונתבדר.";
    else if (conv === null || conv > 100) msg = "🐢 איטי: בכיוון השטוח (y) הצעדים קטנים מדי. נסה momentum, או LR גדול יותר.";
    else msg = mom > 0 ? "✅ מתכנס. שים לב איך momentum מקצר את הדרך בכיוון השטוח, אבל גדול מדי גורם ל'החטאה' וסיבובים." : "✅ מתכנס יפה. עכשיו הגדל את a ותראה איך אותו LR מתחיל לקפוץ.";
    q("msg").textContent = msg;
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
