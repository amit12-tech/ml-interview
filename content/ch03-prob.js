/* Chapter 3: Probability & statistics */
G.chapter({
  id: "prob",
  group: "math",
  title: "הסתברות וסטטיסטיקה",
  sub: "התפלגויות, Bayes, MLE/MAP, בדיקת השערות, Entropy ו-KL",
  intro: String.raw`מודלים לא מחזירים "תשובה". הם מחזירים הסתברות. הפרק הזה נותן את השפה כדי להסביר מאיפה באות פונקציות ה-loss, למה רגולריזציה עובדת, ואיך יודעים שניסוי A/B באמת הצליח.`,
  html: String.raw`
  <h2>מושגי בסיס</h2>
  <div class="concept">
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>תוחלת \(E[X]\)</dt><dd>הממוצע המשוקלל: \(\sum x\,p(x)\). לינארית תמיד: \(E[aX+bY] = aE[X]+bE[Y]\), גם כשהם תלויים.</dd>
      <dt>שונות \(\mathrm{Var}(X)\)</dt><dd>\(E[(X-\mu)^2] = E[X^2] - \mu^2\). \(\mathrm{Var}(aX) = a^2\mathrm{Var}(X)\).</dd>
      <dt>Covariance</dt><dd>\(E[(X-\mu_X)(Y-\mu_Y)]\). חיובי = עולים יחד.</dd>
      <dt>Correlation \(\rho\)</dt><dd>covariance מנורמל ל-\([-1, 1]\). מודד רק קשר <b>לינארי</b>. \(\rho=0\) לא אומר שאין תלות (למשל \(Y = X^2\)).</dd>
      <dt>Independence</dt><dd>\(P(A\cap B) = P(A)P(B)\). בלתי תלויים ⇒ covariance 0, אבל לא להפך.</dd>
    </dl>
    <div class="note trap"><b>מלכודת:</b> Correlation ≠ causation. מכירות גלידה וטביעות עולות יחד בגלל גורם שלישי (הקיץ). בראיונות על A/B testing ועל features זה עולה הרבה.</div>
  </div>

  <h2>ההתפלגויות שצריך להכיר</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>התפלגות</th><th>מתארת</th><th>תוחלת</th><th>שונות</th><th>ב-ML</th></tr></thead>
    <tbody>
      <tr><td><b>Bernoulli(p)</b></td><td>ניסוי אחד: הצלחה/כישלון</td><td>\(p\)</td><td>\(p(1-p)\)</td><td>סיווג בינארי, log-loss</td></tr>
      <tr><td><b>Binomial(n,p)</b></td><td>מספר הצלחות מתוך \(n\)</td><td>\(np\)</td><td>\(np(1-p)\)</td><td>CTR, המרות ב-A/B</td></tr>
      <tr><td><b>Categorical</b></td><td>אחת מתוך \(K\) קטגוריות</td><td>–</td><td>–</td><td>softmax, טוקן הבא ב-LLM</td></tr>
      <tr><td><b>Poisson(λ)</b></td><td>מספר אירועים בפרק זמן</td><td>\(\lambda\)</td><td>\(\lambda\)</td><td>בקשות לשנייה, ספירות</td></tr>
      <tr><td><b>Normal(μ,σ²)</b></td><td>סכום של הרבה השפעות קטנות</td><td>\(\mu\)</td><td>\(\sigma^2\)</td><td>רעש, אתחול משקלים, MSE</td></tr>
      <tr><td><b>Exponential(λ)</b></td><td>זמן עד האירוע הבא</td><td>\(1/\lambda\)</td><td>\(1/\lambda^2\)</td><td>זמני הגעה, תורים</td></tr>
    </tbody>
  </table></div>
  <div class="concept">
    <h3>משפט הגבול המרכזי <span class="en">· CLT</span></h3>
    <p>הממוצע של הרבה דגימות בלתי תלויות מתפלג בקירוב נורמלית, <b>לא משנה</b> מה ההתפלגות המקורית, עם סטיית תקן \(\sigma/\sqrt n\). זה מה שמאפשר לבנות רווחי סמך ל-CTR או ל-latency ממוצע.</p>
    <p>כלל 68–95–99.7: בתוך \(\pm1\sigma\), \(\pm2\sigma\), \(\pm3\sigma\) מהממוצע.</p>
    <div class="note ee"><b>מהתואר בחשמל:</b> לכן רעש תרמי נורמלי, ולכן מיצוע \(n\) מדידות משפר את ה-SNR פי \(\sqrt n\) ולא פי \(n\).</div>
  </div>

  <h2>משפט Bayes</h2>
  <div class="concept">
    <div class="math">\[ P(A\mid B) = \frac{P(B\mid A)\,P(A)}{P(B)} \qquad \text{posterior} = \frac{\text{likelihood}\times\text{prior}}{\text{evidence}} \]</div>
    <p>הדוגמה הקלאסית: בדיקה למחלה נדירה. גם בדיקה "מדויקת ב-99%" נותנת הרבה false positives כשהמחלה נדירה, כי יש הרבה יותר בריאים שהבדיקה יכולה לטעות עליהם. זה <b>base rate fallacy</b>, וזה בדיוק המצב בזיהוי הונאות: גם מודל טוב יציף אנליסטים בהתרעות שווא אם רק 0.1% מהעסקאות הן הונאה.</p>
  </div>
  <div data-widget="bayes"></div>
  <div data-ex="bayes"></div>

  <div class="concept">
    <h3>Naive Bayes</h3>
    <p>מניחים שה-features בלתי תלויים בהינתן ה-class: \(P(x_1..x_d\mid y) = \prod_i P(x_i\mid y)\). ההנחה כמעט תמיד שגויה, ובכל זאת המסווג עובד טוב בטקסט (ספאם) כי הוא צריך רק לדרג נכון, לא להעריך הסתברויות מדויקות. מהיר, צריך מעט נתונים, baseline מצוין.</p>
  </div>

  <h2>MLE ו-MAP: מאיפה באות פונקציות ה-loss</h2>
  <div class="concept">
    <h3>Maximum Likelihood Estimation</h3>
    <p>בוחרים את הפרמטרים שתחתם הנתונים שראינו הכי סבירים. בפועל ממקסמים log-likelihood (סכום במקום מכפלה, ויציב נומרית):</p>
    <div class="math">\[ \hat\theta_{MLE} = \arg\max_\theta \sum_i \log p(x_i\mid\theta) \]</div>
    <ul class="tight">
      <li>מטבע: 7 עץ מתוך 10 ⇒ \(\hat p = 0.7\).</li>
      <li>רעש <b>נורמלי</b> סביב התחזית ⇒ MLE שקול ל-<b>MSE</b>.</li>
      <li>label <b>Bernoulli</b> ⇒ MLE שקול ל-<b>binary cross-entropy</b> (log-loss).</li>
      <li>label קטגורי ⇒ <b>cross-entropy</b> עם softmax. כך מאמנים גם LLM-ים: next-token prediction.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> "למה cross-entropy ולא MSE לסיווג?" כי היא נובעת מ-MLE על Bernoulli, היא קמורה עבור logistic regression (MSE עם sigmoid לא), והגרדיאנט שלה לא נעלם כשהמודל טועה בביטחון.</div>
  </div>
  <div class="concept">
    <h3>MAP: להוסיף prior</h3>
    <div class="math">\[ \hat\theta_{MAP} = \arg\max_\theta \Big[\sum_i \log p(x_i\mid\theta) + \log p(\theta)\Big] \]</div>
    <p>ה-prior הוא רגולריזציה: <b>prior נורמלי</b> על המשקלים = <b>L2</b> (Ridge, weight decay). <b>prior לפלאסי</b> = <b>L1</b> (Lasso). ככל שיש יותר נתונים, ה-likelihood שולט וה-prior פחות משנה.</p>
  </div>
  <div data-ex="mle"></div>

  <h2>Entropy, Cross-Entropy ו-KL</h2>
  <div class="concept">
    <div class="math">\[ H(p) = -\sum_x p(x)\log p(x) \qquad H(p,q) = -\sum_x p(x)\log q(x) \qquad D_{KL}(p\|q) = H(p,q) - H(p) \]</div>
    <ul class="tight">
      <li><b>Entropy</b>: כמה "הפתעה" או אי-ודאות יש בהתפלגות. מטבע הוגן = 1 ביט. משמשת ב-decision trees (information gain).</li>
      <li><b>Cross-entropy</b>: העלות של קידוד \(p\) עם קוד שבנוי ל-\(q\). ה-loss של סיווג.</li>
      <li><b>KL divergence</b>: ה"מרחק" בין התפלגויות. לא סימטרי ותמיד \(\ge 0\). מופיע ב-VAE, ב-knowledge distillation, ב-RLHF (כדי שהמודל לא יתרחק מדי מהמקורי) ובמדידת data drift.</li>
    </ul>
    <div class="note ee"><b>מהתואר בחשמל:</b> זו תורת האינפורמציה של Shannon, אותה entropy מקורס תקשורת.</div>
  </div>
  <div data-ex="entropy"></div>

  <h2>בדיקת השערות ו-A/B testing</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>\(H_0\)</b>: אין הבדל בין A ל-B. <b>p-value</b>: ההסתברות לראות תוצאה קיצונית לפחות כמו מה שראינו, <b>אם \(H_0\) נכונה</b>. זו <b>לא</b> ההסתברות ש-\(H_0\) נכונה.</li>
      <li><b>Type I</b> (\(\alpha\), בדרך כלל 5%): הכרזנו על הבדל כשאין. false positive.</li>
      <li><b>Type II</b> (\(\beta\)): פספסנו הבדל אמיתי. <b>Power</b> = \(1-\beta\), בדרך כלל 80%.</li>
      <li><b>Confidence interval</b> של 95%: אם נחזור על הניסוי הרבה פעמים, 95% מהרווחים שנבנה יכילו את הערך האמיתי.</li>
      <li>גודל המדגם הדרוש גדל כמו \(1/\delta^2\): כדי לזהות אפקט קטן פי 2 צריך פי 4 משתמשים.</li>
    </ul>
    <div class="note trap"><b>מלכודות ב-A/B:</b> <b>peeking</b> (להסתכל כל יום ולעצור כשזה מובהק מנפח את ה-false positives); <b>multiple testing</b> (20 מדדים ⇒ אחד "מובהק" במקרה; Bonferroni); <b>novelty effect</b>; <b>network effects</b> (משתמשים בקבוצות שונות משפיעים זה על זה); <b>SRM</b> (sample ratio mismatch: אם ביקשת 50/50 וקיבלת 52/48, יש באג בהקצאה).</div>
  </div>
  `,
  exercises: {
    bayes: {
      title: "Bayes: התרעת הונאה",
      task: String.raw`<p>1% מהעסקאות הן הונאה. המודל מזהה 99% מההונאות (recall), ומסמן בטעות 5% מהעסקאות התקינות. עסקה סומנה. מה ההסתברות שהיא באמת הונאה?</p>`,
      answer: 0.0099 / (0.0099 + 0.0495), tol: 0.01, placeholder: "למשל 0.3",
      hint: String.raw`<p>חשוב על 10,000 עסקאות: כמה הונאות מסומנות, וכמה תקינות מסומנות?</p>`,
      solution: String.raw`<p>מתוך 10,000: 100 הונאות, מהן 99 מסומנות. 9,900 תקינות, מהן 495 מסומנות.</p><p>\(P = \frac{99}{99+495} \approx 0.167\). רק אחת מכל שש התרעות אמיתית. זה ה-precision של המודל, והוא נמוך למרות שהמודל "מדויק".</p>`,
    },
    mle: {
      title: "MLE של Bernoulli",
      task: String.raw`<p>משתמש ראה 40 המלצות ולחץ על 6. מה אומדן ה-MLE ל-CTR שלו?</p>`,
      answer: 0.15, tol: 0.001,
      solution: String.raw`<p>\(\hat p = 6/40 = 0.15\). שים לב: למשתמש שראה 2 ולחץ על 2 ה-MLE הוא 1.0, וזה ברור שמוגזם. MAP עם prior (למשל Beta, או פשוט smoothing: \((k+\alpha)/(n+\alpha+\beta)\)) מתקן את זה למשתמשים עם מעט נתונים.</p>`,
    },
    entropy: {
      title: "Entropy",
      task: String.raw`<p>מה ה-entropy בביטים של התפלגות אחידה על 8 תוצאות?</p>`,
      answer: 3, tol: 0.001,
      solution: String.raw`<p>\(H = -\sum \frac18\log_2\frac18 = \log_2 8 = 3\) ביטים. התפלגות אחידה על \(K\) תוצאות היא בעלת ה-entropy המקסימלית, \(\log_2 K\).</p>`,
    },
  },
  quiz: [
    { q: "מה המשמעות של p-value = 0.03?",
      o: ["יש 3% סיכוי שהשערת האפס נכונה ואין הבדל", "יש 97% סיכוי שהגרסה החדשה באמת טובה יותר", "בהנחה שאין הבדל, יש 3% סיכוי לתוצאה קיצונית כזו או יותר", "גודל האפקט הוא 3% ביחס לקבוצת הביקורת"], a: 2,
      why: "p-value מחושב בהנחה ש-H0 נכונה. הוא לא אומר כלום ישירות על ההסתברות ש-H0 נכונה, ולא על גודל האפקט." },
    { q: "מזעור MSE ברגרסיה שקול ל-MLE תחת איזו הנחה?",
      o: ["רעש נורמלי סביב התחזית", "רעש אחיד", "labels בינאריים", "features בלתי תלויים"], a: 0,
      why: String.raw`ה-log של צפיפות נורמלית הוא \(-\frac{(y-\hat y)^2}{2\sigma^2}\) + קבוע. למקסם אותו = למזער ריבוע שגיאה.` },
    { q: "רגולריזציית L2 שקולה ל-MAP עם איזה prior על המשקלים?",
      o: ["Laplace", "Uniform", "Poisson", "Gaussian"], a: 3,
      why: String.raw`\(\log\) של Gaussian הוא \(-w^2/2\sigma^2\), כלומר עונש ריבועי. Laplace נותן \(-|w|\), כלומר L1.` },
    { q: String.raw`\(X\) ו-\(Y\) עם correlation 0. מה בהכרח נכון?`,
      o: ["הם בלתי תלויים", "אין ביניהם קשר לינארי", "אחד מהם קבוע", "הם בעלי אותה שונות"], a: 1,
      why: String.raw`correlation מודד רק קשר לינארי. \(Y = X^2\) עם \(X\) סימטרי סביב 0 נותן correlation 0 ותלות מלאה.` },
    { q: "בניסוי A/B בודקים 20 מדדים, ואחד יצא מובהק ב-p<0.05. מה הבעיה?",
      o: ["אין בעיה: כל מדד נבדק בנפרד מול α=0.05", "Multiple testing: בממוצע אחד מ-20 ייצא מובהק במקרה", "צריך לבדוק עוד מדדים כדי שהתוצאה תהיה יציבה", "p-value לא רלוונטי ל-A/B, רק confidence interval"], a: 1,
      why: "עם 20 בדיקות ו-α=0.05, מצפים לכ-1 false positive. מתקנים עם Bonferroni או מגדירים מראש מדד ראשי אחד." },
    { q: "מה KL divergence מודד?",
      o: ["כמה התפלגות q שונה מ-p, במונחי עלות קידוד עודפת", "את המרחק האוקלידי בין שני וקטורים", "את השונות של התפלגות", "את ה-correlation בין שני משתנים"], a: 0,
      why: String.raw`\(D_{KL}(p\|q) = H(p,q) - H(p)\): כמה ביטים עודפים משלמים כשמקודדים את \(p\) עם קוד שבנוי ל-\(q\). לא סימטרי, ולכן לא מטריקה אמיתית.` },
  ],
  open: [
    { q: "איך היית מתכנן ומנתח A/B test למודל המלצות חדש?",
      a: String.raw`<ol class="tight"><li><b>מדד ראשי</b> שנקבע מראש (למשל CTR או הכנסה למשתמש), ו-guardrail metrics (latency, שיעור תלונות).</li>
      <li><b>יחידת הקצאה</b>: משתמש, לא בקשה, כדי שאותו משתמש לא יראה את שתי הגרסאות. hash יציב של user_id.</li>
      <li><b>גודל מדגם</b> לפי power analysis: MDE (האפקט המינימלי שמעניין), α=0.05, power=0.8. משם נגזר משך הניסוי, לפחות שבוע מלא בגלל עונתיות.</li>
      <li><b>בדיקות תקינות</b>: SRM, A/A test.</li>
      <li><b>ניתוח</b>: t-test או bootstrap על ההפרש, רווח סמך, בלי peeking (או sequential testing אם חייבים לעצור מוקדם). לבדוק segments, בזהירות מ-multiple testing.</li>
      <li>לפני ה-A/B: <b>offline evaluation</b> ו-shadow deployment כדי לסנן מודלים גרועים בזול.</li></ol>` },
    { q: "הסבר את ההבדל בין MLE ל-MAP, ומתי זה משנה.",
      a: String.raw`<p>MLE ממקסם רק את ה-likelihood של הנתונים. MAP מוסיף prior על הפרמטרים, ולכן שקול ל-MLE עם רגולריזציה (Gaussian prior = L2).</p>
      <p>זה משנה כשיש <b>מעט נתונים</b> ביחס למספר הפרמטרים: MLE יעשה overfit (משתמש שלחץ 2 מ-2 מקבל CTR של 100%), ו-MAP מושך את האומדן לכיוון ה-prior. עם הרבה נתונים שניהם מתכנסים לאותו פתרון.</p>` },
    { q: "למה מאמנים מסווגים עם log-loss ולא עם accuracy?",
      a: String.raw`<p>Accuracy היא פונקציית מדרגות: שינוי קטן במשקלים לא משנה אותה, ולכן הגרדיאנט אפס כמעט בכל מקום ואי אפשר לבצע GD.</p>
      <p>Log-loss גזירה, נובעת מ-MLE, ומענישה גם על <b>ביטחון</b>: תחזית של 0.51 ושל 0.99 לאותה דוגמה חיובית שונות מאוד ב-loss. כך מקבלים הסתברויות מכוילות, שחשובות כשמחליטים על סף או מחשבים תוחלת רווח.</p>` },
  ],
});

/* ---------- widget: base-rate / Bayes ---------- */
G.widget("bayes", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Bayes בתדירויות טבעיות</h3>
    <div class="sub">10,000 עסקאות. כל ריבוע הוא 25 עסקאות. שנה את שיעור ההונאה ואת איכות המודל, וראה כמה מההתרעות אמיתיות.</div>
    <div class="ctrl">
      <label>שיעור הונאה (prior) <input type="range" min="0.1" max="30" step="0.1" value="1"><output></output></label>
      <label>Recall (sensitivity) <input type="range" min="50" max="100" step="1" value="99"><output></output></label>
      <label>False positive rate <input type="range" min="0.1" max="20" step="0.1" value="5"><output></output></label>
    </div>
    <svg viewBox="0 0 400 168" role="img" aria-label="רשת של 400 ריבועים לפי סוג"></svg>
    <div class="stats">
      <div class="stat"><b data-s="tp"></b><small>הונאות שזוהו (TP)</small></div>
      <div class="stat"><b data-s="fp"></b><small>התרעות שווא (FP)</small></div>
      <div class="stat"><b data-s="post"></b><small>P(הונאה | התרעה)</small></div>
    </div>
    <div class="legend" style="display:flex;gap:14px;flex-wrap:wrap;font-size:13.5px;margin-top:8px;color:var(--ink-soft)">
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--ok)"></i> TP</span>
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--bad)"></i> FP</span>
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--warm)"></i> הונאה שפוספסה (FN)</span>
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--line)"></i> תקינה, לא סומנה</span>
    </div>`;
  const ins = [...el.querySelectorAll("input")];
  const svg = el.querySelector("svg");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  function draw() {
    const [prev, sens, fpr] = ins.map(i => +i.value / 100);
    ins.forEach(i => i.nextElementSibling.textContent = (+i.value) + "%");
    const N = 10000;
    const pos = N * prev, tp = pos * sens, fn = pos - tp, fp = (N - pos) * fpr;
    const cells = 400, per = N / cells;
    const nTP = Math.round(tp / per), nFN = Math.round(fn / per), nFP = Math.round(fp / per);
    let h = "";
    for (let i = 0; i < cells; i++) {
      const col = i < nTP ? "var(--ok)" : i < nTP + nFN ? "var(--warm)" : i < nTP + nFN + nFP ? "var(--bad)" : "var(--line)";
      const r = Math.floor(i / 25), c = i % 25;
      h += `<rect x="${400 - 16 * (c + 1) + 1}" y="${r * 10.5 + 1}" width="14" height="8.5" rx="2" fill="${col}"/>`;
    }
    svg.innerHTML = h;
    q("tp").textContent = Math.round(tp).toLocaleString();
    q("fp").textContent = Math.round(fp).toLocaleString();
    q("post").textContent = (tp / (tp + fp) * 100).toFixed(1) + "%";
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
