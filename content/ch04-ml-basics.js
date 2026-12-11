/* Chapter 4: ML fundamentals */
G.chapter({
  id: "basics",
  group: "ml",
  title: "יסודות Machine Learning",
  sub: "Bias-Variance, Overfitting, רגולריזציה, Cross-Validation, Data Leakage ו-Features",
  main: true,
  intro: String.raw`השאלות מהפרק הזה מופיעות כמעט בכל ראיון ML, כולל למשרות שהן בעיקר הנדסיות. הן בודקות אם אתה מבין <b>למה</b> מודל נכשל, לא רק איך מריצים <code>fit()</code>.`,
  html: String.raw`
  <h2>סוגי למידה</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>סוג</th><th>יש labels?</th><th>דוגמאות</th></tr></thead>
    <tbody>
      <tr><td><b>Supervised</b></td><td>כן</td><td>סיווג (ספאם/לא), רגרסיה (מחיר דירה), ranking</td></tr>
      <tr><td><b>Unsupervised</b></td><td>לא</td><td>clustering, הורדת מימד, anomaly detection</td></tr>
      <tr><td><b>Self-supervised</b></td><td>ה-label נוצר מהנתונים עצמם</td><td>LLM חוזה את הטוקן הבא, BERT ממלא מילה מוסתרת, contrastive learning</td></tr>
      <tr><td><b>Reinforcement</b></td><td>תגמול, לא label</td><td>משחקים, רובוטיקה, RLHF ל-LLM, bandits להמלצות</td></tr>
    </tbody>
  </table></div>

  <h2>Train / Validation / Test</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Train</b>: עליו המודל לומד את המשקלים.</li>
      <li><b>Validation</b>: עליו בוחרים היפר-פרמטרים, ארכיטקטורה ו-threshold, ועושים early stopping.</li>
      <li><b>Test</b>: נגיעה <b>אחת</b> בסוף, כדי לדווח ביצועים. אם בחרת מודל לפי ה-test, הוא הפך ל-validation והמספר שלו אופטימי מדי.</li>
    </ul>
    <div class="note trap"><b>מלכודת:</b> בנתונים עם זמן (מכירות, הונאות, קליקים) <b>לא מערבבים</b> אקראית. מאמנים על העבר ובודקים על העתיד, אחרת המודל "רואה את העתיד" והביצועים בייצור יאכזבו.</div>
  </div>

  <h2>Bias-Variance Tradeoff</h2>
  <div class="concept">
    <div class="math">\[ E\big[(y - \hat f(x))^2\big] = \underbrace{\mathrm{Bias}[\hat f(x)]^2}_{\text{מודל פשוט מדי}} + \underbrace{\mathrm{Var}[\hat f(x)]}_{\text{רגיש מדי לנתונים}} + \underbrace{\sigma^2}_{\text{רעש שאי אפשר להוריד}} \]</div>
    <div class="table-wrap"><table>
      <thead><tr><th></th><th>High Bias (Underfitting)</th><th>High Variance (Overfitting)</th></tr></thead>
      <tbody>
        <tr><td><b>סימן</b></td><td>שגיאה גבוהה גם ב-train וגם ב-validation</td><td>train מצוין, validation גרוע. פער גדול</td></tr>
        <tr><td><b>מה עוזר</b></td><td>מודל מורכב יותר, עוד features, פחות רגולריזציה, אימון ארוך יותר</td><td>עוד נתונים, רגולריזציה, מודל פשוט יותר, dropout, early stopping, augmentation, ensembles (bagging)</td></tr>
        <tr><td><b>מה לא יעזור</b></td><td>עוד נתונים מאותו סוג</td><td>מודל גדול יותר (בדרך כלל)</td></tr>
      </tbody>
    </table></div>
    <div class="note analogy"><b>אנלוגיה:</b> סטודנט שמשנן את הפתרונות של מבחני העבר (variance גבוה) לעומת סטודנט שלמד רק נוסחה אחת לכל דבר (bias גבוה). הראשון ייכשל בשאלה חדשה; השני ייכשל בכל שאלה שלא מתאימה לנוסחה.</div>
    <div class="note ee"><b>מהתואר בחשמל:</b> overfitting זה כמו filter עם רוחב סרט גדול מדי: הוא "מתאים" גם את הרעש. רגולריזציה היא low-pass filter על מורכבות המודל.</div>
  </div>

  <div data-widget="poly"></div>
  <div data-ex="bv"></div>

  <div class="concept">
    <h3>Learning curves</h3>
    <p>גרף של שגיאת train ושל validation כפונקציה של <b>כמות הנתונים</b>. אם שתי העקומות התכנסו לערך גבוה, עוד נתונים לא יעזרו (bias). אם יש פער שעדיין נסגר, עוד נתונים כן יעזרו (variance). זו התשובה הכי טובה ל"כדאי לנו להשקיע בתיוג עוד נתונים?".</p>
    <p><b>Double descent:</b> ברשתות עמוקות מאוד, אחרי נקודת ה-overfitting, הגדלה נוספת של המודל לפעמים <b>מורידה</b> שוב את שגיאת ה-test. זו חלק מהסיבה שמודלים ענקיים עובדים. טוב להכיר, לא חובה.</p>
  </div>

  <h2>רגולריזציה</h2>
  <div class="concept">
    <div class="math">\[ \text{Ridge (L2)}: \; L + \lambda\|w\|_2^2 \qquad \text{Lasso (L1)}: \; L + \lambda\|w\|_1 \qquad \text{Elastic Net}: \text{both} \]</div>
    <ul class="tight">
      <li><b>L2</b> מכווצת את כל המשקלים בהדרגה, אף אחד לא מתאפס. טובה כשהרבה features תורמים קצת, ועם features מתואמים.</li>
      <li><b>L1</b> מאפסת משקלים ⇒ <b>feature selection</b> אוטומטי. גיאומטרית: ה"יהלום" של L1 נוגע בקווי הגובה בפינות, שם חלק מהקואורדינטות אפס.</li>
      <li><b>Dropout</b>: מכבים נוירונים אקראית באימון. כמו לאמן ensemble של רשתות. באינפרנס מכבים אותו (<code>model.eval()</code>!).</li>
      <li><b>Early stopping</b>: עוצרים כשה-validation loss מפסיק להשתפר.</li>
      <li><b>Data augmentation</b>: סיבובים, חיתוכים, רעש, back-translation. "עוד נתונים" בחינם.</li>
    </ul>
    <div class="note trap"><b>מלכודת:</b> רגולריזציה רגישה לסקאלה. בלי נרמול, \(\lambda\) אחד מעניש feature בסקאלה קטנה (שצריך משקל גדול) הרבה יותר מאחד בסקאלה גדולה.</div>
  </div>

  <h2>Cross-Validation</h2>
  <div class="concept">
    <p><b>K-Fold</b>: מחלקים ל-\(K\) חלקים, מאמנים \(K\) פעמים, כל פעם חלק אחר הוא ה-validation, וממצעים. נותן אומדן יציב יותר ומנצל את כל הנתונים. \(K=5\) או \(10\) נפוצים.</p>
    <ul class="tight">
      <li><b>Stratified</b>: שומר על יחס ה-classes בכל fold. חובה כשיש חוסר איזון.</li>
      <li><b>Group K-Fold</b>: כל הדגימות של אותו משתמש/מטופל באותו fold, אחרת המודל לומד לזהות את המשתמש ולא את התופעה.</li>
      <li><b>Time series split</b>: חלון מתרחב, תמיד validation אחרי ה-train בזמן.</li>
    </ul>
  </div>
  <div data-ex="kfold"></div>

  <h2>Data Leakage: הבאג השקט</h2>
  <div class="concept">
    <p>Leakage = מידע שלא יהיה זמין בזמן התחזית בייצור "נוזל" לאימון. התוצאה: ביצועים מדהימים ב-offline וכישלון בייצור. סימן אזהרה: AUC של 0.99 בבעיה קשה.</p>
    <ul class="tight">
      <li><b>Target leakage</b>: feature שנגזר מה-label. למשל "סיבת ביטול המנוי" במודל שחוזה ביטול.</li>
      <li><b>Preprocessing leakage</b>: חישוב ממוצע/סטיית תקן לנרמול, או imputation, על <b>כל</b> הנתונים לפני ה-split. צריך <code>fit</code> רק על ה-train (ב-sklearn: <code>Pipeline</code>).</li>
      <li><b>Temporal leakage</b>: features שמחושבים עם נתונים מאחרי רגע התחזית. למשל "מספר רכישות החודש" כשהתחזית היא באמצע החודש. פתרון: <b>point-in-time correct joins</b>.</li>
      <li><b>Duplicates</b>: אותה דוגמה (או כמעט) גם ב-train וגם ב-test.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> כשמתארים פרויקט, להזכיר שבדקת leakage זה סימן לבגרות. כ-Full Stack, תחשוב על זה כמו race condition: לא רואים אותו בבדיקות, רק בייצור.</div>
  </div>

  <h2>Feature Engineering</h2>
  <div class="concept">
    <div class="table-wrap"><table>
      <thead><tr><th>סוג נתון</th><th>טיפול נפוץ</th></tr></thead>
      <tbody>
        <tr><td>מספרי עם סקאלות שונות</td><td>StandardScaler (ממוצע 0, סטיית תקן 1) או MinMax. חשוב ל-kNN, SVM, רשתות ורגולריזציה. <b>לא</b> נחוץ לעצים.</td></tr>
        <tr><td>מספרי עם זנב ארוך (הכנסה, ספירות)</td><td>\(\log(1+x)\), או binning</td></tr>
        <tr><td>קטגורי, מעט ערכים</td><td>One-hot</td></tr>
        <tr><td>קטגורי, הרבה ערכים (user_id, zip)</td><td>Target encoding (עם CV כדי למנוע leakage), hashing trick, או embedding נלמד</td></tr>
        <tr><td>ערכים חסרים</td><td>Imputation (חציון/ממוצע) ועוד עמודה בינארית "היה חסר". לפעמים החוסר עצמו אינפורמטיבי.</td></tr>
        <tr><td>זמן</td><td>שעה, יום בשבוע, חג; קידוד מחזורי עם sin/cos; "זמן מאז האירוע האחרון"</td></tr>
        <tr><td>טקסט</td><td>TF-IDF כ-baseline, embeddings ממודל מאומן מראש</td></tr>
      </tbody>
    </table></div>
  </div>

  <h2>נתונים לא מאוזנים</h2>
  <div class="concept">
    <p>כש-99.9% מהדוגמאות שליליות, מודל שתמיד אומר "לא" מקבל accuracy של 99.9% ולא שווה כלום.</p>
    <ul class="tight">
      <li><b>מדדים נכונים</b>: precision, recall, PR-AUC (פרק 6).</li>
      <li><b>Class weights</b>: להעניש טעות על המיעוט יותר. <code>class_weight="balanced"</code>.</li>
      <li><b>Resampling</b>: undersampling של הרוב, oversampling של המיעוט, SMOTE. רק על ה-train!</li>
      <li><b>Threshold tuning</b>: לבחור את הסף לפי עלות עסקית של FP מול FN, לא 0.5 אוטומטית.</li>
      <li>אם עשית undersampling, ההסתברויות שהמודל מחזיר כבר לא מכוילות. צריך לתקן אותן או לעשות calibration.</li>
    </ul>
  </div>

  <div class="concept">
    <h3>Curse of dimensionality</h3>
    <p>ככל שיש יותר מימדים, הנקודות מתרחקות זו מזו וכל המרחקים נעשים דומים. kNN ו-clustering נפגעים קודם. צריך כמות נתונים שגדלה אקספוננציאלית כדי "למלא" את המרחב. פתרונות: feature selection, PCA, embeddings.</p>
  </div>
  `,
  exercises: {
    bv: {
      title: "פירוק השגיאה",
      task: String.raw`<p>למודל יש bias של 0.3, variance של 0.05, ורעש בנתונים \(\sigma^2 = 0.1\). מה ה-MSE הצפוי?</p>`,
      answer: 0.24, tol: 0.001,
      hint: String.raw`<p>שים לב שבנוסחה ה-bias בריבוע.</p>`,
      solution: String.raw`<p>\(0.3^2 + 0.05 + 0.1 = 0.09 + 0.05 + 0.1 = 0.24\). גם מודל מושלם לא ירד מתחת ל-0.1.</p>`,
    },
    kfold: {
      title: "K-Fold",
      task: String.raw`<p>5-fold CV על 2,000 דוגמאות. על כמה דוגמאות מאומן כל אחד מ-5 המודלים?</p>`,
      answer: 1600, tol: 0, placeholder: "מספר",
      solution: String.raw`<p>כל fold הוא 400 דוגמאות. כל מודל מתאמן על 4 folds = 1,600 ונבדק על 400. כל דוגמה משמשת ל-validation בדיוק פעם אחת.</p>`,
    },
  },
  quiz: [
    { q: "שגיאת train: 2%. שגיאת validation: 25%. מה המצב?",
      o: ["Underfitting", "Overfitting (variance גבוה)", "המודל מושלם", "יש בעיה ב-learning rate"], a: 1,
      why: "פער גדול בין train ל-validation הוא הסימן הקלאסי ל-overfitting. פתרונות: רגולריזציה, עוד נתונים, מודל פשוט יותר." },
    { q: "שגיאת train ושגיאת validation שתיהן 30%, והן קרובות. מה יעזור?",
      o: ["עוד נתונים מאותו סוג", "יותר dropout", "מודל מורכב יותר או features טובים יותר", "early stopping מוקדם יותר"], a: 2,
      why: "שגיאה גבוהה בשניהם = bias גבוה (underfitting). המודל לא מספיק חזק. עוד נתונים לא יעזרו, ורגולריזציה רק תחמיר." },
    { q: "איזו רגולריזציה נוטה לאפס משקלים לגמרי?",
      o: ["L2 (Ridge)", "Dropout", "Batch Normalization", "L1 (Lasso)"], a: 3,
      why: "ל-L1 יש 'פינות' על הצירים, ושם האופטימום נוטה ליפול. לכן היא עושה feature selection." },
    { q: "נרמלת את כל הנתונים עם StandardScaler ואז חילקת ל-train/test. מה הבעיה?",
      o: ["Data leakage: הממוצע וסטיית התקן חושבו גם מה-test", "אין בעיה, כי הנרמול לא תלוי ב-labels", "StandardScaler לא עובד על נתוני test חדשים", "צריך MinMax כי StandardScaler מניח נורמליות"], a: 0,
      why: "סטטיסטיקות ה-test נכנסו לאימון. צריך fit על ה-train בלבד ו-transform על השאר. Pipeline ב-sklearn עושה את זה נכון." },
    { q: "מודל לחיזוי נטישת לקוחות קיבל AUC=0.99. אחד ה-features: 'מספר פניות לשירות לקוחות בחודש האחרון'. מה תבדוק קודם?",
      o: ["להגדיל את המודל, כי AUC גבוה מראה שיש לו קיבולת", "אם ה-feature מחושב על תקופה שאחרי רגע התחזית", "להוסיף dropout כדי למנוע overfitting על ה-feature", "לעבור ל-accuracy כי AUC לא מתאים לבעיית נטישה"], a: 1,
      why: "ביצועים טובים מדי בבעיה קשה הם דגל אדום ל-leakage. לקוח שכבר החליט לעזוב מתקשר לבטל, וזה 'מגלה' את ה-label." },
    { q: "יש לך נתוני מטופלים, כמה רשומות לכל מטופל. איך תעשה CV?",
      o: ["K-Fold רגיל עם ערבוב", "Leave-one-out", "Group K-Fold לפי מזהה מטופל", "בלי CV, רק train/test"], a: 2,
      why: "אחרת רשומות של אותו מטופל יהיו גם ב-train וגם ב-validation, והמודל ילמד לזהות מטופלים ולא את המחלה." },
  ],
  open: [
    { q: "הסבר את ה-bias-variance tradeoff ואיך מאבחנים אותו בפועל.",
      a: String.raw`<p>שגיאת המודל מתפרקת ל-bias² (הנחות פשטניות מדי), variance (רגישות לדגימה הספציפית של הנתונים) ורעש בלתי ניתן להורדה. מודל מורכב יותר מוריד bias ומעלה variance.</p>
      <p><b>אבחון:</b> משווים שגיאת train לשגיאת validation, ולשגיאה "אנושית" או baseline. train גבוה ⇒ bias. פער גדול ⇒ variance. learning curves עוזרות להחליט אם עוד נתונים ישתלמו.</p>
      <p><b>טיפול:</b> bias ⇒ מודל חזק יותר, features, פחות רגולריזציה. variance ⇒ נתונים, רגולריזציה, ensembles, augmentation.</p>` },
    { q: "תן דוגמאות ל-data leakage שנתקלת בהן או שאתה מכיר, ואיך מונעים.",
      a: String.raw`<ul class="tight"><li>נרמול/imputation על כל ה-dataset לפני split ⇒ Pipeline שמתאים רק על train.</li>
      <li>Target encoding בלי CV ⇒ encoding out-of-fold.</li>
      <li>Features עם מידע מהעתיד ⇒ point-in-time joins, feature store עם timestamps, split לפי זמן.</li>
      <li>אותו משתמש ב-train וב-test ⇒ group split.</li>
      <li>Duplicates ⇒ dedup לפני split.</li></ul>
      <p>ובאופן כללי: לשאול על כל feature "האם הערך הזה ידוע ברגע שהמודל צריך לחזות בייצור?".</p>` },
    { q: "יש לך 1% דוגמאות חיוביות. איך אתה ניגש לבעיה?",
      a: String.raw`<p>קודם מדדים: לא accuracy, אלא precision/recall/PR-AUC, ולהבין מה העלות של FP מול FN בעסק.</p>
      <p>אחר כך: baseline עם class weights; ניסוי עם undersampling של השליליים (גם מאיץ אימון) או oversampling; מודלים שמתמודדים טוב (gradient boosting עם <code>scale_pos_weight</code>); בחירת threshold לפי עקומת PR והעלות העסקית; ובדיקה שה-split הוא stratified.</p>
      <p>אם צריך הסתברויות אמיתיות (למשל לתמחור), לכייל אחרי resampling.</p>` },
  ],
});

/* ---------- widget: polynomial fit, train vs test error ---------- */
G.widget("poly", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Overfitting חי</h3>
    <div class="sub">12 נקודות אימון (כחול) מעקומה אמיתית עם רעש. מתאימים פולינום. הנקודות האפורות הן test. הגדל את הדרגה ותראה מתי ה-test מתחיל לסבול, ואז הוסף רגולריזציה.</div>
    <svg viewBox="0 0 400 230" role="img" aria-label="התאמת פולינום לנקודות"></svg>
    <div class="ctrl">
      <label>דרגת הפולינום <input type="range" min="1" max="11" step="1" value="3"><output></output></label>
      <label>רגולריזציה \(\log_{10}\lambda\) <input type="range" min="-8" max="1" step="0.5" value="-8"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="tr"></b><small>Train MSE</small></div>
      <div class="stat"><b data-s="te"></b><small>Test MSE</small></div>
      <div class="stat"><b data-s="w"></b><small>\(\|w\|\)</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const ins = [...el.querySelectorAll("input")];
  const svg = el.querySelector("svg");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gauss = () => { const u = Math.max(rnd(), 1e-9), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const f = (x) => Math.sin(2.6 * x) * 0.8 + 0.3 * x;
  const train = Array.from({ length: 12 }, (_, i) => { const x = -1 + 2 * (i + 0.5) / 12 + (rnd() - 0.5) * 0.08; return [x, f(x) + 0.22 * gauss()]; });
  const test = Array.from({ length: 60 }, () => { const x = -1 + 2 * rnd(); return [x, f(x) + 0.22 * gauss()]; });
  function fit(deg, lam) {
    const d = deg + 1;
    const A = Array.from({ length: d }, () => new Array(d).fill(0));
    const b = new Array(d).fill(0);
    for (const [x, y] of train) {
      const p = Array.from({ length: d }, (_, k) => x ** k);
      for (let i = 0; i < d; i++) { b[i] += p[i] * y; for (let j = 0; j < d; j++) A[i][j] += p[i] * p[j]; }
    }
    for (let i = 1; i < d; i++) A[i][i] += lam * train.length;
    for (let i = 0; i < d; i++) A[i][i] += 1e-10;
    // Gaussian elimination with partial pivoting
    for (let c = 0; c < d; c++) {
      let piv = c;
      for (let r = c + 1; r < d; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
      for (let r = c + 1; r < d; r++) { const m = A[r][c] / A[c][c]; for (let k = c; k < d; k++) A[r][k] -= m * A[c][k]; b[r] -= m * b[c]; }
    }
    const w = new Array(d).fill(0);
    for (let i = d - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < d; k++) s -= A[i][k] * w[k]; w[i] = s / A[i][i]; }
    return w;
  }
  const pred = (w, x) => w.reduce((s, c, k) => s + c * x ** k, 0);
  const mse = (w, pts) => pts.reduce((s, [x, y]) => s + (pred(w, x) - y) ** 2, 0) / pts.length;
  function draw() {
    const deg = +ins[0].value, ll = +ins[1].value;
    ins[0].nextElementSibling.textContent = deg;
    ins[1].nextElementSibling.textContent = ll <= -8 ? "0" : "1e" + ll;
    const lam = ll <= -8 ? 0 : 10 ** ll;
    const w = fit(deg, lam);
    const X = (x) => 20 + (x + 1) / 2 * 360, Y = (y) => 115 - y * 70;
    const clipY = (y) => Math.max(-1.6, Math.min(1.6, y));
    let h = "";
    let truth = "", curve = "";
    for (let i = 0; i <= 160; i++) { const x = -1 + 2 * i / 160; truth += `${X(x).toFixed(1)},${Y(f(x)).toFixed(1)} `; curve += `${X(x).toFixed(1)},${Y(clipY(pred(w, x))).toFixed(1)} `; }
    h += `<polyline points="${truth}" fill="none" stroke="var(--ok)" stroke-width="1.5" stroke-dasharray="5 4" opacity=".8"/>`;
    h += test.map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.4" fill="var(--ink-soft)" opacity=".45"/>`).join("");
    h += `<polyline points="${curve}" fill="none" stroke="var(--warm)" stroke-width="2.6"/>`;
    h += train.map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4" fill="var(--accent)"/>`).join("");
    svg.innerHTML = h;
    const tr = mse(w, train), te = mse(w, test);
    q("tr").textContent = tr.toFixed(3);
    q("te").textContent = te > 99 ? ">99" : te.toFixed(3);
    q("w").textContent = Math.hypot(...w.slice(1)) > 999 ? ">999" : Math.hypot(...w.slice(1)).toFixed(1);
    q("msg").textContent = te > 0.12 && tr > 0.08
      ? "Underfitting: גם ה-train וגם ה-test גרועים. המודל פשוט מדי (bias)."
      : te > tr * 2.2 && te > 0.09
        ? "Overfitting: ה-train כמעט מושלם, ה-test מתדרדר והמשקלים מתפוצצים. נסה להעלות את λ."
        : "איזון טוב: הקו הכתום קרוב לעקומה האמיתית (מקווקו ירוק).";
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
