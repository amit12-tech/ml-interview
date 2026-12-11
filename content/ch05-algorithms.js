/* Chapter 5: Classic algorithms */
G.chapter({
  id: "algos",
  group: "ml",
  title: "אלגוריתמים קלאסיים",
  sub: "רגרסיה לינארית ולוגיסטית, עצים, Random Forest, Gradient Boosting, SVM, kNN, K-Means",
  intro: String.raw`לא צריך לזכור כל נוסחה. צריך לדעת להסביר כל אלגוריתם במשפט אחד, מה ההנחות שלו, מתי הוא עובד ומתי לא. ועל נתונים טבלאיים, לדעת למה Gradient Boosting הוא בדרך כלל התשובה.`,
  html: String.raw`
  <h2>מודלים לינאריים</h2>
  <div class="concept">
    <h3>Linear Regression</h3>
    <div class="math">\[ \hat y = w^Tx + b \qquad L = \frac1n\sum_i (y_i - \hat y_i)^2 \]</div>
    <p>הנחות: קשר לינארי, שגיאות בלתי תלויות עם שונות קבועה (homoscedasticity), ללא multicollinearity חמור. היתרון הגדול: <b>פרשנות</b>. כל מקדם אומר בכמה \(y\) משתנה כשה-feature עולה ב-1, כשכל השאר קבועים.</p>
    <p>קשרים לא לינאריים? אפשר להוסיף features כמו \(x^2\) או \(\log x\). המודל עדיין "לינארי" בפרמטרים.</p>
  </div>
  <div class="concept">
    <h3>Logistic Regression</h3>
    <div class="math">\[ P(y=1\mid x) = \sigma(w^Tx+b) = \frac{1}{1+e^{-(w^Tx+b)}} \qquad \log\frac{p}{1-p} = w^Tx + b \]</div>
    <p>למרות השם, זה מודל <b>סיווג</b>. הוא לינארי ב-log-odds, ולכן גבול ההחלטה שלו הוא קו ישר (היפר-מישור). כל מקדם \(w_j\) אומר שה-odds מוכפלים ב-\(e^{w_j}\) כשה-feature עולה ב-1. מאומן עם log-loss, קמור, מהיר, ונותן הסתברויות מכוילות יחסית. baseline מצוין לכל בעיית סיווג.</p>
    <p>לרב-מחלקתי: <b>softmax regression</b> (multinomial).</p>
  </div>
  <div data-ex="logit"></div>

  <h2>kNN</h2>
  <div class="concept">
    <p>אין אימון: שומרים את כל הנתונים. בתחזית מוצאים את \(k\) השכנים הקרובים ולוקחים הצבעת רוב (או ממוצע). \(k\) קטן = variance גבוה; \(k\) גדול = bias גבוה.</p>
    <p>חסרונות: איטי בתחזית (\(O(n)\) בלי אינדקס), רגיש לסקאלה (חייבים נרמול) ול-curse of dimensionality. בפועל, הרעיון חי היום כ-<b>vector search</b> על embeddings.</p>
  </div>

  <h2>עצי החלטה</h2>
  <div class="concept">
    <h3>Decision Tree</h3>
    <p>בכל צומת בוחרים feature וסף שמחלקים את הנתונים לשתי קבוצות "טהורות" ככל האפשר. בוחרים את הפיצול שממקסם ירידה ב-impurity:</p>
    <div class="math">\[ \text{Gini} = 1 - \sum_k p_k^2 \qquad \text{Entropy} = -\sum_k p_k\log_2 p_k \]</div>
    <p>ברגרסיה: מזעור ה-variance בכל צד.</p>
    <ul class="tight">
      <li>✅ פרשנות, לא צריך נרמול, מטפל בקשרים לא לינאריים ובאינטראקציות, מתמודד עם features קטגוריים וחסרים.</li>
      <li>❌ עץ עמוק עושה overfit קשה (variance גבוה). פתרון: max_depth, min_samples_leaf, pruning. או: הרבה עצים.</li>
    </ul>
  </div>
  <div data-ex="gini"></div>

  <div class="concept">
    <h3>Random Forest <span class="en">· Bagging</span></h3>
    <p>מאמנים הרבה עצים עמוקים, כל אחד על <b>bootstrap sample</b> (דגימה עם החזרה) ועם <b>תת-קבוצה אקראית של features</b> בכל פיצול, וממצעים. המיצוע מוריד variance; הרנדומיות בפיצולים מקטינה את הקורלציה בין העצים, וזה מה שגורם למיצוע לעבוד.</p>
    <p>בונוס: <b>OOB error</b>. כל עץ לא ראה כ-37% מהדוגמאות, ואפשר לבדוק עליהן בלי validation set.</p>
  </div>
  <div data-ex="bag"></div>

  <div class="concept">
    <h3>Gradient Boosting <span class="en">· XGBoost, LightGBM, CatBoost</span></h3>
    <p>מאמנים עצים <b>רדודים</b> אחד אחרי השני. כל עץ חדש לומד לתקן את השגיאות (ליתר דיוק, את הגרדיאנט השלילי של ה-loss, שב-MSE הוא בדיוק ה-residuals) של כל מה שלפניו:</p>
    <div class="math">\[ F_m(x) = F_{m-1}(x) + \eta\,h_m(x) \]</div>
    <p>Boosting מוריד בעיקר <b>bias</b>. היפר-פרמטרים עיקריים: מספר העצים + learning rate (מתואמים: LR קטן דורש יותר עצים), עומק, subsample, רגולריזציה. משתמשים ב-early stopping על validation.</p>
    <div class="note interview"><b>בראיון:</b> "איזה מודל לנתונים טבלאיים?" כמעט תמיד GBDT (LightGBM/XGBoost) כ-baseline חזק. רשתות עמוקות מנצחות בטקסט, תמונה, אודיו ורצפים, אבל על טבלאות GBDT עדיין מוביל ברוב המקרים, מהיר יותר ודורש פחות כוונון.</div>
  </div>

  <div class="table-wrap"><table>
    <thead><tr><th></th><th>Bagging (Random Forest)</th><th>Boosting (GBDT)</th></tr></thead>
    <tbody>
      <tr><td><b>אימון</b></td><td>במקביל, עצים בלתי תלויים</td><td>סדרתי, כל עץ תלוי בקודמים</td></tr>
      <tr><td><b>עצים</b></td><td>עמוקים (variance גבוה, bias נמוך)</td><td>רדודים (weak learners)</td></tr>
      <tr><td><b>מוריד בעיקר</b></td><td>Variance</td><td>Bias</td></tr>
      <tr><td><b>Overfitting</b></td><td>עמיד מאוד; עוד עצים לא מזיקים</td><td>יכול לעשות overfit עם יותר מדי עצים</td></tr>
      <tr><td><b>כוונון</b></td><td>כמעט עובד out-of-the-box</td><td>דורש יותר כוונון, ובדרך כלל מנצח</td></tr>
    </tbody>
  </table></div>

  <h2>SVM</h2>
  <div class="concept">
    <p>מחפש את המפריד עם ה-<b>margin</b> הגדול ביותר בין המחלקות. רק הנקודות הקרובות לגבול (support vectors) קובעות אותו. \(C\) קובע כמה מותר לטעות (soft margin): \(C\) גדול = פחות טעויות באימון, יותר overfit.</p>
    <p><b>Kernel trick</b>: מחשבים מכפלות סקלריות במרחב מימד גבוה בלי לעבור אליו בפועל (RBF, פולינומי), וכך מקבלים גבול לא לינארי. היה מלך ה-ML לפני deep learning; היום פחות נפוץ, כי הוא לא גדל טוב למיליוני דוגמאות (\(O(n^2)\) עד \(O(n^3)\)).</p>
  </div>

  <h2>Unsupervised: Clustering</h2>
  <div class="concept">
    <h3>K-Means</h3>
    <ol class="tight">
      <li>בוחרים \(K\) מרכזים התחלתיים (עדיף <b>k-means++</b>: מרכזים מפוזרים).</li>
      <li><b>Assign:</b> כל נקודה למרכז הקרוב.</li>
      <li><b>Update:</b> כל מרכז עובר לממוצע הנקודות שלו.</li>
      <li>חוזרים עד שאין שינוי. מובטחת התכנסות, אבל למינימום מקומי, ולכן מריצים כמה פעמים.</li>
    </ol>
    <p>מניח אשכולות "עגולים" בגודל דומה. בחירת \(K\): elbow method, silhouette score, או לפי הצורך העסקי.</p>
  </div>
  <div data-widget="kmeans"></div>
  <div class="concept">
    <h3>חלופות</h3>
    <ul class="tight">
      <li><b>DBSCAN</b>: לפי צפיפות. מוצא אשכולות בכל צורה, מסמן outliers, לא צריך \(K\). רגיש לבחירת \(\varepsilon\).</li>
      <li><b>Hierarchical</b>: בונה עץ (dendrogram) של מיזוגים. טוב להבנת מבנה, לא גדל טוב.</li>
      <li><b>GMM</b>: גרסה "רכה" של K-Means. כל נקודה מקבלת הסתברות לכל אשכול; אשכולות אליפטיים. מאומן עם EM.</li>
      <li><b>Anomaly detection</b>: Isolation Forest (נקודה חריגה מתבודדת בפחות פיצולים), autoencoders (שגיאת שחזור גבוהה).</li>
    </ul>
  </div>

  <h2>מה לבחור מתי</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>מצב</th><th>התחלה טובה</th></tr></thead>
    <tbody>
      <tr><td>טבלאי, רוצים ביצועים</td><td>LightGBM / XGBoost</td></tr>
      <tr><td>צריך פרשנות או רגולציה</td><td>Logistic/linear regression, עץ רדוד, GBDT + SHAP</td></tr>
      <tr><td>מעט נתונים</td><td>מודל לינארי עם רגולריזציה, Naive Bayes</td></tr>
      <tr><td>טקסט, תמונות, אודיו</td><td>מודל מאומן מראש (Transformer/CNN) + fine-tuning או embeddings</td></tr>
      <tr><td>latency של מיקרו-שניות</td><td>מודל לינארי, עץ קטן</td></tr>
      <tr><td>בלי labels</td><td>K-Means/DBSCAN, Isolation Forest, embeddings + clustering</td></tr>
    </tbody>
  </table></div>
  <div class="note interview"><b>בראיון:</b> תמיד להתחיל מ-baseline פשוט (ממוצע, חוק עסקי, logistic regression) ורק אז לסבך. מראיינים אוהבים לשמוע "הייתי מתחיל מ-X כדי שיהיה לי מספר להשוות אליו".</div>
  `,
  exercises: {
    logit: {
      title: "Logistic regression",
      task: String.raw`<p>למודל: \(w^Tx + b = \ln 3\). מה \(P(y=1\mid x)\)?</p>`,
      answer: 0.75, tol: 0.001,
      hint: String.raw`<p>\(\sigma(z) = \frac{1}{1+e^{-z}}\), ו-\(e^{-\ln 3} = 1/3\).</p>`,
      solution: String.raw`<p>\(\sigma(\ln 3) = \frac{1}{1+1/3} = 0.75\). או דרך odds: \(\log\frac{p}{1-p} = \ln 3\) ⇒ odds = 3 ⇒ \(p = 3/4\).</p>`,
    },
    gini: {
      title: "Gini impurity",
      task: String.raw`<p>בצומת יש 4 דוגמאות חיוביות ו-6 שליליות. מה ה-Gini impurity?</p>`,
      answer: 0.48, tol: 0.001,
      solution: String.raw`<p>\(1 - (0.4^2 + 0.6^2) = 1 - 0.52 = 0.48\). צומת טהור = 0; המקסימום לשתי מחלקות = 0.5.</p>`,
    },
    bag: {
      title: "למה ממצעים",
      task: String.raw`<p>יש 4 מודלים <b>בלתי תלויים</b>, לכל אחד שונות של 0.2 בתחזית. מה השונות של הממוצע שלהם?</p>`,
      answer: 0.05, tol: 0.001,
      solution: String.raw`<p>\(\mathrm{Var}(\frac1n\sum X_i) = \sigma^2/n = 0.2/4 = 0.05\). בפועל העצים מתואמים (correlation \(\rho\)), והשונות היא \(\rho\sigma^2 + \frac{1-\rho}{n}\sigma^2\). לכן Random Forest מגריל features: כדי להוריד את \(\rho\).</p>`,
    },
  },
  quiz: [
    { q: "מה ההבדל המרכזי בין Random Forest ל-Gradient Boosting?",
      o: ["RF משתמש בעצים עמוקים ו-Boosting ברשתות נוירונים קטנות", "RF ממצע עצים שאומנו במקביל; Boosting מוסיף עצים ברצף שמתקנים שגיאות", "Boosting מאמן עצים במקביל, ו-RF מאמן אותם אחד אחרי השני", "RF מוריד בעיקר bias, ו-Boosting מוריד בעיקר variance"], a: 1,
      why: "Bagging = מקבילי ומיצוע של עצים עמוקים. Boosting = סדרתי, עצים רדודים שמתקנים residuals." },
    { q: "איזה מודל לא צריך נרמול features?",
      o: ["kNN", "SVM עם RBF", "Decision Tree", "Logistic regression עם L2"], a: 2,
      why: "עץ מחפש סף על כל feature בנפרד, וסקאלה לא משנה את סדר הערכים. מודלים מבוססי מרחק או רגולריזציה רגישים לסקאלה." },
    { q: "מקדם של feature ב-logistic regression הוא 0.7. מה המשמעות?",
      o: ["ההסתברות לחיובי עולה ב-0.7 כשה-feature עולה ב-1", "ה-feature אחראי ל-70% מהתחזית של המודל", "הדיוק של המודל עולה ב-70% בזכות ה-feature", String.raw`ה-odds מוכפלים ב-\(e^{0.7}\approx2\) כשה-feature עולה ב-1`], a: 3,
      why: "המודל לינארי ב-log-odds. עלייה של 1 ב-feature מוסיפה 0.7 ל-log-odds, כלומר מכפילה את ה-odds ב-e^0.7." },
    { q: "K-Means מתכנס לתוצאות שונות בכל ריצה. למה?",
      o: ["הוא מתכנס למינימום מקומי שתלוי באתחול", "יש באג", "K-Means לא דטרמיניסטי מטבעו גם עם אותו אתחול", "בגלל נרמול"], a: 0,
      why: "הפונקציה לא קמורה. פתרון: k-means++ ומספר אתחולים (n_init), ולקחת את הטוב ביותר." },
    { q: "איזה אלגוריתם הכי מתאים למציאת אשכולות בצורה לא סדירה ולזיהוי outliers?",
      o: ["K-Means", "DBSCAN", "Linear regression", "PCA"], a: 1,
      why: "DBSCAN עובד לפי צפיפות, לא מניח צורה, ומסמן נקודות שלא שייכות לשום אזור צפוף כרעש." },
    { q: "ב-Gradient Boosting עם MSE, על מה מאומן כל עץ חדש?",
      o: ["על ה-labels המקוריים", "על דגימה אקראית של features", "על ה-residuals של המודל עד כה", "על הממוצע של כל העצים"], a: 2,
      why: "ה-residuals הם הגרדיאנט השלילי של MSE. לכן השם: gradient descent במרחב הפונקציות." },
  ],
  open: [
    { q: "הסבר איך עובד Gradient Boosting ומה ההיפר-פרמטרים החשובים בו.",
      a: String.raw`<p>מתחילים מתחזית קבועה (למשל ממוצע). בכל סיבוב מחשבים את הגרדיאנט של ה-loss לפי התחזית הנוכחית (ב-MSE: ה-residuals), מאמנים עץ רדוד שחוזה אותו, ומוסיפים אותו למודל כפול learning rate. בסוף, התחזית היא סכום כל העצים.</p>
      <p><b>היפר-פרמטרים:</b> n_estimators ו-learning_rate (טרייד-אוף; early stopping קובע את המספר), max_depth או num_leaves (מורכבות האינטראקציות), subsample ו-colsample (רנדומיות נגד overfit), min_child_weight, ורגולריזציית L1/L2 על ערכי העלים.</p>
      <p>XGBoost מוסיף נגזרת שנייה ורגולריזציה; LightGBM בונה עצים לפי עלים (leaf-wise) עם histogram binning ולכן מהיר מאוד; CatBoost מטפל היטב ב-features קטגוריים.</p>` },
    { q: "אתה צריך להסביר למנהל מוצר למה המודל דחה בקשת הלוואה. איך?",
      a: String.raw`<p>אם אפשר, מודל שקוף מלכתחילה (logistic regression או scorecard), במיוחד בתחום מפוקח.</p>
      <p>עם GBDT או רשת: <b>SHAP values</b> נותנים לכל feature את התרומה שלו לתחזית הספציפית (local explanation), ו-feature importance גלובלי מסכם את המודל. אפשר גם counterfactual: "אם ההכנסה הייתה גבוהה ב-X, הבקשה הייתה מאושרת".</p>
      <p>חשוב להזהיר: SHAP מסביר את <b>המודל</b>, לא סיבתיות בעולם. ולבדוק fairness: שה-features לא משמשים proxy למאפיינים מוגנים.</p>` },
  ],
});

/* ---------- widget: K-Means step by step ---------- */
G.widget("kmeans", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>K-Means צעד אחר צעד</h3>
    <div class="sub">לחץ "צעד" כדי לעבור בין שיוך נקודות לעדכון מרכזים. נסה K שונה מ-3, ונסה אתחול חדש כמה פעמים: לפעמים תיתקע במינימום מקומי.</div>
    <svg viewBox="0 0 400 240" role="img" aria-label="נקודות ומרכזי אשכולות"></svg>
    <div class="ctrl">
      <label>K <input type="range" min="2" max="6" step="1" value="3"><output></output></label>
      <span class="btn-row start" style="flex:1 1 auto">
        <button type="button" class="btn primary small" data-a="step">צעד</button>
        <button type="button" class="btn ghost small" data-a="run">הרץ עד התכנסות</button>
        <button type="button" class="btn ghost small" data-a="init">אתחול חדש</button>
      </span>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="it"></b><small>איטרציה</small></div>
      <div class="stat"><b data-s="phase"></b><small>השלב הבא</small></div>
      <div class="stat"><b data-s="inertia"></b><small>Inertia (סכום ריבועי מרחקים)</small></div>
    </div>`;
  const svg = el.querySelector("svg");
  const kIn = el.querySelector("input");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const COLS = ["var(--accent)", "var(--warm)", "var(--ok)", "var(--bad)", "var(--cool)", "var(--ink)"];
  let seed = 3;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = () => { const u = Math.max(rnd(), 1e-9), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const blobs = [[100, 70, 22], [290, 80, 28], [190, 175, 25]];
  const pts = [];
  blobs.forEach(([x, y, s]) => { for (let i = 0; i < 45; i++) pts.push([x + g() * s, y + g() * s * 0.8]); });
  let C = [], assign = [], it = 0, nextAssign = true, done = false;
  function init() {
    const K = +kIn.value;
    kIn.nextElementSibling.textContent = K;
    C = Array.from({ length: K }, () => [20 + rnd() * 360, 20 + rnd() * 200]);
    assign = pts.map(() => -1); it = 0; nextAssign = true; done = false;
    draw();
  }
  function step() {
    if (done) return;
    if (nextAssign) {
      const old = assign.join();
      assign = pts.map(([x, y]) => { let b = 0, bd = Infinity; C.forEach(([cx, cy], k) => { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; b = k; } }); return b; });
      if (assign.join() === old) done = true;
      it++;
    } else {
      C = C.map((c, k) => { const m = pts.filter((_, i) => assign[i] === k); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : c; });
    }
    nextAssign = !nextAssign;
    draw();
  }
  function draw() {
    let h = pts.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${assign[i] < 0 ? "var(--ink-soft)" : COLS[assign[i]]}" opacity="${assign[i] < 0 ? .5 : .8}"/>`).join("");
    h += C.map(([x, y], k) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle r="9" fill="var(--card)" stroke="${COLS[k]}" stroke-width="3"/><path d="M-4 -4L4 4M4 -4L-4 4" stroke="${COLS[k]}" stroke-width="2.5"/></g>`).join("");
    svg.innerHTML = h;
    const inertia = assign[0] < 0 ? "–" : Math.round(pts.reduce((s, [x, y], i) => s + (x - C[assign[i]][0]) ** 2 + (y - C[assign[i]][1]) ** 2, 0) / 100).toLocaleString();
    q("it").textContent = it;
    q("phase").textContent = done ? "התכנס ✓" : nextAssign ? "שיוך נקודות" : "הזזת מרכזים";
    q("inertia").textContent = inertia;
  }
  el.querySelector('[data-a="step"]').addEventListener("click", step);
  el.querySelector('[data-a="run"]').addEventListener("click", () => { for (let i = 0; i < 100 && !done; i++) step(); });
  el.querySelector('[data-a="init"]').addEventListener("click", init);
  kIn.addEventListener("input", init);
  init();
});
