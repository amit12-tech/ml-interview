/* Chapter 6: Evaluation metrics */
G.chapter({
  id: "metrics",
  group: "ml",
  title: "מדדי הערכה",
  sub: "Confusion matrix, Precision/Recall/F1, ROC-AUC מול PR-AUC, מדדי רגרסיה ו-ranking, Calibration",
  main: true,
  intro: String.raw`"המודל מדויק ב-95%" לא אומר כלום בלי הקשר. מראיינים בודקים אם אתה יודע לבחור מדד שמתאים לבעיה העסקית, ואם אתה מבין את הטרייד-אופים בין המדדים.`,
  html: String.raw`
  <h2>Confusion Matrix</h2>
  <div class="concept">
    <div class="cm" style="max-width:420px">
      <div></div><div class="h">חזוי: חיובי</div><div class="h">חזוי: שלילי</div>
      <div class="h">באמת חיובי</div><div class="tp"><b>TP</b>זוהה נכון</div><div class="fn"><b>FN</b>פספוס</div>
      <div class="h">באמת שלילי</div><div class="fp"><b>FP</b>אזעקת שווא</div><div class="tn"><b>TN</b>נדחה נכון</div>
    </div>
    <div class="math">\[ \text{Precision} = \frac{TP}{TP+FP} \qquad \text{Recall} = \frac{TP}{TP+FN} \qquad F_1 = \frac{2PR}{P+R} \]</div>
    <ul class="tight">
      <li><b>Precision</b>: "מתוך מה שסימנתי, כמה באמת?" חשוב כש-FP יקר: ספאם שחוסם מייל חשוב, המלצה לא רלוונטית.</li>
      <li><b>Recall</b> (= sensitivity, TPR): "מתוך כל החיוביים, כמה מצאתי?" חשוב כש-FN יקר: סרטן, הונאה, כשל בטיחותי.</li>
      <li><b>F1</b>: ממוצע הרמוני, נמוך אם אחד מהשניים נמוך. \(F_\beta\) נותן משקל \(\beta\) פעמים יותר ל-recall.</li>
      <li><b>Specificity</b> = TN/(TN+FP). <b>FPR</b> = 1 − specificity.</li>
      <li><b>Accuracy</b> = (TP+TN)/הכול. מטעה בנתונים לא מאוזנים.</li>
    </ul>
    <div class="note analogy"><b>אנלוגיה:</b> רשת דייגים. Recall: כמה מהדגים בים תפסת. Precision: כמה ממה שברשת הוא דגים ולא נעליים ישנות. רשת ענקית = recall גבוה, precision נמוך.</div>
  </div>

  <div data-widget="threshold"></div>
  <div data-ex="f1"></div>

  <h2>ROC-AUC מול PR-AUC</h2>
  <div class="concept">
    <p>שני המדדים לא תלויים בסף מסוים: הם מסכמים את כל הספים.</p>
    <ul class="tight">
      <li><b>ROC</b>: TPR (recall) מול FPR. <b>AUC</b> = ההסתברות שדוגמה חיובית אקראית תקבל ציון גבוה יותר מדוגמה שלילית אקראית. 0.5 = ניחוש, 1 = מושלם.</li>
      <li><b>PR curve</b>: precision מול recall. ה-baseline שלה הוא שיעור החיוביים (למשל 0.01), לא 0.5.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> "למה PR-AUC ולא ROC-AUC בהונאות?" כשהשליליים הם 99.9%, FPR נשאר קטן גם כשיש אלפי false positives (המכנה ענק), ולכן ROC נראה מצוין. Precision חושף את זה מיד. ROC-AUC טוב להשוואת יכולת הדירוג כשהמחלקות מאוזנות יחסית.</div>
  </div>
  <div data-ex="fpr"></div>

  <h2>מדדי רגרסיה</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>מדד</th><th>נוסחה</th><th>מתי</th></tr></thead>
    <tbody>
      <tr><td><b>MSE / RMSE</b></td><td>\(\frac1n\sum(y-\hat y)^2\)</td><td>מעניש שגיאות גדולות חזק. RMSE ביחידות של \(y\).</td></tr>
      <tr><td><b>MAE</b></td><td>\(\frac1n\sum|y-\hat y|\)</td><td>עמיד ל-outliers. ממזער אותו = חציון.</td></tr>
      <tr><td><b>MAPE</b></td><td>\(\frac1n\sum|\frac{y-\hat y}{y}|\)</td><td>אחוזים, קל להסביר. מתפוצץ כש-\(y\approx0\).</td></tr>
      <tr><td><b>\(R^2\)</b></td><td>\(1 - \frac{SS_{res}}{SS_{tot}}\)</td><td>כמה מהשונות מוסברת. 0 = כמו לחזות ממוצע.</td></tr>
      <tr><td><b>Quantile loss</b></td><td>pinball</td><td>כשרוצים P90, למשל זמן משלוח "כמעט בטוח".</td></tr>
    </tbody>
  </table></div>

  <h2>מדדי Ranking והמלצות</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Precision@k / Recall@k</b>: כמה מה-\(k\) הראשונים רלוונטיים.</li>
      <li><b>MRR</b>: ממוצע של \(1/\text{rank}\) של התוצאה הרלוונטית הראשונה. טוב לחיפוש עם תשובה אחת נכונה.</li>
      <li><b>NDCG@k</b>: מתחשב בדרגות רלוונטיות ובמיקום, עם הנחה לוגריתמית. הסטנדרט בחיפוש והמלצות.</li>
      <li><b>MAP</b>: ממוצע ה-precision בכל מיקום שבו יש פריט רלוונטי.</li>
      <li>מעבר לדיוק: coverage, diversity, novelty. ובסוף, מדד אונליין (CTR, זמן צפייה, המרות) ב-A/B.</li>
    </ul>
  </div>

  <h2>Calibration</h2>
  <div class="concept">
    <p>מודל מכויל: מבין כל הדוגמאות שקיבלו 0.8, בערך 80% באמת חיוביות. חשוב כשמשתמשים בהסתברות עצמה: תמחור לפי סיכון, הכפלת CTR בערך הצעה במכרזי פרסום, או שילוב של כמה מודלים.</p>
    <ul class="tight">
      <li>בודקים עם <b>reliability diagram</b> ו-<b>Brier score</b> / ECE.</li>
      <li>מתקנים עם <b>Platt scaling</b> (logistic על הציון) או <b>isotonic regression</b>, על validation set נפרד. ברשתות: <b>temperature scaling</b>.</li>
      <li>רשתות עמוקות נוטות להיות overconfident; resampling ו-class weights שוברים כיול.</li>
    </ul>
  </div>

  <h2>Offline מול Online</h2>
  <div class="concept">
    <p>מדד offline טוב יותר לא מבטיח שיפור בייצור. סיבות: הנתונים ההיסטוריים הושפעו מהמודל הישן (feedback loop / selection bias), המדד לא מתואם עם המטרה העסקית, latency גבוה יותר פוגע בחוויה, או distribution shift.</p>
    <p>לכן: offline metric כמסנן → shadow mode → A/B test עם מדד עסקי ו-guardrails.</p>
  </div>
  `,
  exercises: {
    f1: {
      title: "Precision, Recall, F1",
      task: String.raw`<p>TP = 40, FP = 10, FN = 40. מה ה-F1?</p>`,
      answer: 2 * 0.8 * 0.5 / 1.3, tol: 0.005,
      hint: String.raw`<p>Precision = 40/50, Recall = 40/80.</p>`,
      solution: String.raw`<p>P = 0.8, R = 0.5. \(F_1 = \frac{2\cdot0.8\cdot0.5}{1.3} \approx 0.615\). שים לב שהוא קרוב יותר לנמוך מבין השניים, בניגוד לממוצע רגיל (0.65).</p>`,
    },
    fpr: {
      title: "למה ROC מטעה",
      task: String.raw`<p>1,000,000 עסקאות, 1,000 הונאות. המודל מזהה 900 מהן, ומסמן גם 9,990 עסקאות תקינות. מה ה-FPR? (ואז חשב לבד את ה-precision)</p>`,
      answer: 9990 / 999000, tol: 0.01, placeholder: "למשל 0.05",
      solution: String.raw`<p>FPR = 9,990 / 999,000 = <b>0.01</b>, נראה מעולה. אבל precision = 900 / (900 + 9,990) ≈ <b>0.083</b>: 11 מכל 12 התרעות הן שווא. ROC "מסתיר" את זה, PR חושף.</p>`,
    },
  },
  quiz: [
    { q: "במודל לגילוי סרטן, מה חשוב יותר למקסם?",
      o: ["Precision", "Accuracy", "Recall", "Specificity"], a: 2,
      why: "פספוס (FN) עולה בחיים. מעדיפים יותר בדיקות המשך מיותרות (FP) על פני חולה שלא זוהה." },
    { q: "במסנן ספאם, איזו טעות בדרך כלל יקרה יותר?",
      o: ["FP: מייל חשוב הלך לספאם", "FN: ספאם הגיע לתיבה", "שתיהן זהות", "אף אחת"], a: 0,
      why: "לפספס חוזה עבודה כי הוא בספאם גרוע יותר מלמחוק עוד פרסומת. לכן מכוונים ל-precision גבוה." },
    { q: "מה המשמעות של ROC-AUC = 0.85?",
      o: ["המודל צודק ב-85% מהדוגמאות בסף של 0.5", "בזוג אקראי (חיובי, שלילי), ב-85% החיובי מקבל ציון גבוה יותר", "ה-precision של המודל הוא 0.85 בכל סף", "85% מהדוגמאות החיוביות זוהו על ידי המודל"], a: 1,
      why: "AUC הוא מדד דירוג. זו ההסתברות שהמודל מדרג נכון זוג אקראי של חיובי ושלילי." },
    { q: "מה קורה ל-precision ול-recall כשמעלים את סף ההחלטה?",
      o: ["שניהם עולים", "שניהם יורדים", "Precision יורד, recall עולה", "Precision בדרך כלל עולה, recall יורד"], a: 3,
      why: "סף גבוה = מסמנים פחות, רק מקרים בטוחים. פחות FP (precision עולה), יותר פספוסים (recall יורד)." },
    { q: "יש לך outliers קיצוניים ב-target של רגרסיה, ואתה לא רוצה שהם ישלטו. איזה loss?",
      o: ["MSE", "MAE או Huber", "Cross-entropy", "Hinge"], a: 1,
      why: "MSE מעניש בריבוע ולכן outlier אחד שולט. MAE לינארי; Huber משלב: ריבועי ליד 0 ולינארי רחוק." },
    { q: "מודל בפרסום חוזה CTR, וההצעה במכרז = CTR × ערך קליק. איזו תכונה הכי קריטית?",
      o: ["Calibration: שההסתברות תהיה נכונה בערכה", "ROC-AUC גבוה, כדי לדרג נכון את המודעות", "Recall גבוה, כדי לא לפספס קליקים", "מודל קטן, כדי לעמוד ב-latency של המכרז"], a: 0,
      why: "כשמכפילים את ההסתברות בכסף, דירוג טוב לא מספיק. CTR שחוזה 2% כשהאמת 1% יגרום לתשלום כפול." },
  ],
  open: [
    { q: "איך תבחר threshold למודל זיהוי הונאות?",
      a: String.raw`<p>לא 0.5. מגדירים עלויות: כמה עולה הונאה שפוספסה (FN, סכום העסקה + chargeback), וכמה עולה חסימת לקוח תקין (FP, חיכוך, נטישה, עלות אנליסט).</p>
      <p>על validation set מחשבים לכל סף את התוחלת של העלות הכוללת ובוחרים את המינימום. לחלופין, אילוץ תפעולי: "לצוות יש קיבולת ל-500 בדיקות ביום" ⇒ הסף שנותן 500 התרעות, ומדווחים recall בנקודה הזו.</p>
      <p>אפשר גם כמה ספים: מעל 0.95 חסימה אוטומטית, 0.7–0.95 לבדיקה ידנית או אימות נוסף (2FA), מתחת לזה מאשרים. ולעקוב בייצור, כי שיעור ההונאה משתנה.</p>` },
    { q: "ה-AUC עלה ב-offline, אבל ה-A/B לא הראה שיפור. מה יכולות להיות הסיבות?",
      a: String.raw`<ul class="tight"><li>המדד ה-offline לא מתואם עם המטרה העסקית (AUC גלובלי מול מה שקורה ב-top-10).</li>
      <li>Training-serving skew: features מחושבים אחרת בייצור.</li>
      <li>Feedback loop: הנתונים ההיסטוריים נוצרו מההחלטות של המודל הישן.</li>
      <li>Latency גבוה יותר שפוגע בחוויה.</li>
      <li>Distribution shift בין תקופת האימון לניסוי.</li>
      <li>הניסוי חסר power, או שהשיפור קטן מדי להיות מורגש.</li>
      <li>השיפור באוכלוסייה שאינה רלוונטית (למשל משתמשים חדשים שכמעט לא מופיעים).</li></ul>` },
  ],
});

/* ---------- widget: classification threshold ---------- */
G.widget("threshold", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>סף ההחלטה</h3>
    <div class="sub">התפלגות הציונים של המודל לדוגמאות שליליות (אפור) וחיוביות (כחול). הזז את הסף וראה איך ה-confusion matrix והמדדים זזים. אחר כך הקטן את שיעור החיוביים ותראה מה קורה ל-precision.</div>
    <svg viewBox="0 0 400 170" direction="ltr" role="img" aria-label="התפלגות ציונים וסף"></svg>
    <div class="ctrl">
      <label>סף <input type="range" min="0.02" max="0.98" step="0.01" value="0.5"><output></output></label>
      <label>הפרדה בין המחלקות <input type="range" min="0.5" max="4" step="0.1" value="2"><output></output></label>
      <label>שיעור חיוביים <input type="range" min="1" max="50" step="1" value="30"><output></output></label>
    </div>
    <div class="cm">
      <div></div><div class="h">חזוי +</div><div class="h">חזוי −</div>
      <div class="h">אמת +</div><div class="tp"><b data-s="tp"></b>TP</div><div class="fn"><b data-s="fn"></b>FN</div>
      <div class="h">אמת −</div><div class="fp"><b data-s="fp"></b>FP</div><div class="tn"><b data-s="tn"></b>TN</div>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="p"></b><small>Precision</small></div>
      <div class="stat"><b data-s="r"></b><small>Recall</small></div>
      <div class="stat"><b data-s="f1"></b><small>F1</small></div>
      <div class="stat"><b data-s="acc"></b><small>Accuracy</small></div>
      <div class="stat"><b data-s="fpr"></b><small>FPR</small></div>
    </div>`;
  const ins = [...el.querySelectorAll("input")];
  const svg = el.querySelector("svg");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const N = 1000;
  // Scores: logistic of a normal around ±sep/2 in logit space.
  const pdf = (z, m) => Math.exp(-0.5 * (z - m) ** 2) / Math.sqrt(2 * Math.PI);
  const cdf = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  const logit = (p) => Math.log(p / (1 - p));
  function draw() {
    const [th, sep, pr] = ins.map(i => +i.value);
    ins[0].nextElementSibling.textContent = th.toFixed(2);
    ins[1].nextElementSibling.textContent = sep.toFixed(1);
    ins[2].nextElementSibling.textContent = pr + "%";
    const nPos = N * pr / 100, nNeg = N - nPos;
    const zt = logit(th);
    const recall = 1 - cdf(zt - sep / 2), fprv = 1 - cdf(zt + sep / 2);
    const tp = nPos * recall, fn = nPos - tp, fp = nNeg * fprv, tn = nNeg - fp;
    const P = tp + fp ? tp / (tp + fp) : 0, R = recall;
    const F = P + R ? 2 * P * R / (P + R) : 0;
    // Draw densities over score s in (0,1) via change of variables.
    const W = 380, H = 130, x0 = 10;
    // Densities over score s in (0,1) via change of variables, scaled to fit the box.
    const S = Array.from({ length: 199 }, (_, i) => (i + 1) / 200);
    const dens = (m, n) => S.map(s => pdf(logit(s), m) / (s * (1 - s)) * n);
    const dN = dens(-sep / 2, nNeg), dP = dens(sep / 2, nPos);
    // Cap the scale at the 97th percentile so the spikes near 0/1 don't flatten everything.
    const all = [...dN, ...dP].sort((a, b) => a - b);
    const top = all[Math.floor(all.length * 0.97)] || 1;
    const pathFor = (d) => d.map((v, i) => `${(x0 + S[i] * W).toFixed(1)},${(H + 10 - Math.min(v / top * (H - 8), H)).toFixed(1)}`).join(" ");
    const tx = x0 + th * W;
    svg.innerHTML = `
      <rect x="${tx}" y="0" width="${x0 + W - tx}" height="${H + 10}" fill="var(--accent-soft)" opacity=".5"/>
      <polyline points="${x0},${H + 10} ${pathFor(dN)} ${x0 + W},${H + 10}" fill="var(--ink-soft)" fill-opacity=".25" stroke="var(--ink-soft)" stroke-width="1.5"/>
      <polyline points="${x0},${H + 10} ${pathFor(dP)} ${x0 + W},${H + 10}" fill="var(--accent)" fill-opacity=".25" stroke="var(--accent)" stroke-width="2"/>
      <line x1="${tx}" y1="0" x2="${tx}" y2="${H + 10}" stroke="var(--bad)" stroke-width="2.5"/>
      <text x="${tx + 5}" y="14" class="d-small" text-anchor="start">חזוי חיובי</text>
      <text x="${x0}" y="${H + 26}" class="d-small" text-anchor="start">0</text><text x="${x0 + W}" y="${H + 26}" class="d-small" text-anchor="end">1</text>
      <text x="200" y="${H + 26}" class="d-small" text-anchor="middle">ציון המודל</text>`;
    const r = (v) => Math.round(v).toLocaleString();
    q("tp").textContent = r(tp); q("fn").textContent = r(fn); q("fp").textContent = r(fp); q("tn").textContent = r(tn);
    q("p").textContent = P.toFixed(2); q("r").textContent = R.toFixed(2); q("f1").textContent = F.toFixed(2);
    q("acc").textContent = ((tp + tn) / N).toFixed(2); q("fpr").textContent = fprv.toFixed(3);
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
