/* Chapter 12: ML system design + interview wrap-up */
G.chapter({
  id: "design",
  group: "final",
  title: "ML System Design ותרגול מסכם",
  sub: "מסגרת לראיון, שלוש דוגמאות מלאות (הונאות, המלצות, RAG), ואיך להציג את הרקע שלך",
  main: true,
  intro: String.raw`כאן כל החלקים מתחברים: מודל, נתונים, Kafka, feature store, serving, Temporal וניטור. בראיון ML system design אין תשובה אחת נכונה. בודקים אם אתה שואל את השאלות הנכונות, מנמק טרייד-אופים, וחושב על המערכת מקצה לקצה, ולא רק על המודל.`,
  html: String.raw`
  <h2>המסגרת: 8 שלבים ב-45 דקות</h2>
  <div class="concept">
    <ol class="tight">
      <li><b>מטרה עסקית ומדד</b> (5 דק'): מה מנסים לשפר? איך זה נמדד בעסק (הכנסה, הונאות שנחסמו, זמן צפייה)? ומה המדד ה-offline שמתואם איתו?</li>
      <li><b>אילוצים</b>: סקייל (QPS, משתמשים, פריטים), latency, טריות (כמה מהר צריך לשקף אירוע חדש), עלות, פרטיות ורגולציה, explainability.</li>
      <li><b>נתונים ו-labels</b>: מאיפה ה-label? מפורש (תיוג) או משתמע (קליק)? מתי הוא מגיע (מיד או אחרי 60 יום)? bias בנתונים? כמה יש?</li>
      <li><b>Features</b>: משתמש, פריט, הקשר, אינטראקציות. אילו batch ואילו real-time? איך נמנעים מ-leakage ומ-skew?</li>
      <li><b>מודל</b>: baseline פשוט (חוקים, פופולריות, logistic regression) ← GBDT ← deep learning, רק כשיש הצדקה. ה-loss, טיפול בחוסר איזון.</li>
      <li><b>הערכה offline</b>: split לפי זמן, מדדים, ניתוח לפי segments.</li>
      <li><b>Serving</b>: batch/online/streaming, ארכיטקטורה, latency budget, fallback, סקייל.</li>
      <li><b>Online ו-iteration</b>: A/B, ניטור (מערכת, drift, ביצועים), retraining, feedback loops.</li>
    </ol>
    <div class="note interview"><b>בראיון:</b> לצייר בהתחלה תרשים מקצה לקצה עם קופסאות פשוטות, ורק אז לצלול. ולהגיד במפורש "יש כאן טרייד-אוף בין X ל-Y; הייתי בוחר X כי…". מראיין זוכר את הנימוק יותר מהבחירה.</div>
  </div>

  <h2>דוגמה 1: זיהוי הונאות בתשלומים בזמן אמת</h2>
  <div class="concept">
    <h4>1–2. מטרה ואילוצים</h4>
    <p>להקטין הפסדי הונאה בלי לפגוע בלקוחות תקינים. 2,000 TPS בשיא, החלטה בתוך <b>100ms</b> (בתוך זרימת התשלום), 0.1% הונאות. המדד העסקי: דולרים שנחסכו פחות עלות החיכוך (לקוחות שנחסמו בטעות, עלות אנליסטים).</p>
    <h4>3. Labels</h4>
    <p>Chargebacks מגיעים אחרי 30–90 יום (<b>label delay</b>), ובחלק מהעסקאות שחסמנו לעולם לא נדע אם היו הונאה (<b>selective labels</b>). לכן: אנליסטים מתייגים מקרים בבדיקה ידנית, ואחוז קטן ואקראי של עסקאות בסיכון בינוני מאושר בכל זאת כדי ללמוד (exploration).</p>
    <h4>4. Features</h4>
    <ul class="tight">
      <li><b>Real-time / velocity</b> (Flink על Kafka): מספר עסקאות ב-5 דקות / שעה לכרטיס, למכשיר, ל-IP; סכום מצטבר; מדינות שונות בשעה האחרונה.</li>
      <li><b>Batch</b>: היסטוריית משתמש (סכום ממוצע, זמן מאז פתיחת חשבון), סיכון של בית העסק, embeddings של מכשיר/משתמש.</li>
      <li><b>הקשר</b>: סכום ביחס לממוצע של המשתמש, שעה, מכשיר חדש, מרחק ממיקום רגיל.</li>
    </ul>
    <h4>5–6. מודל והערכה</h4>
    <p>GBDT (LightGBM) עם class weights, מהיר ב-CPU (מילי-שניות). split לפי זמן. מדדים: PR-AUC, recall ב-FPR קבוע, ו<b>דולרים</b>: לשקלל לפי סכום העסקה. בעתיד: graph features (כרטיסים שחולקים מכשיר) או מודל רצפים.</p>
    <h4>7. Serving</h4>
    <figure class="diagram" style="box-shadow:none;margin:8px 0">
      <svg viewBox="0 0 720 200" role="img" aria-label="ארכיטקטורת זיהוי הונאות" direction="ltr">
        <defs><marker id="ar12" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--ink-soft)"/></marker></defs>
        <rect x="10" y="20" width="110" height="44" rx="8" class="d-box"/><text x="65" y="47" class="d-label" text-anchor="middle">Payment API</text>
        <rect x="170" y="20" width="140" height="44" rx="8" class="d-ok"/><text x="240" y="40" class="d-label" text-anchor="middle">Fraud scorer</text><text x="240" y="56" class="d-small" text-anchor="middle">p99 &lt; 50ms</text>
        <rect x="360" y="10" width="150" height="34" rx="8" class="d-acc"/><text x="435" y="32" class="d-small" text-anchor="middle">Online features (Redis)</text>
        <rect x="360" y="52" width="150" height="34" rx="8" class="d-box"/><text x="435" y="74" class="d-small" text-anchor="middle">Rules (fallback)</text>
        <rect x="170" y="110" width="140" height="40" rx="8" class="d-warm"/><text x="240" y="135" class="d-label" text-anchor="middle">Kafka</text>
        <rect x="360" y="110" width="150" height="40" rx="8" class="d-box"/><text x="435" y="135" class="d-small" text-anchor="middle">Flink: velocity features</text>
        <rect x="560" y="20" width="150" height="56" rx="8" class="d-cool"/><text x="635" y="42" class="d-label" text-anchor="middle">Review case</text><text x="635" y="60" class="d-small" text-anchor="middle">Temporal workflow</text>
        <rect x="560" y="110" width="150" height="40" rx="8" class="d-box"/><text x="635" y="135" class="d-small" text-anchor="middle">Lake → training (weekly)</text>
        <path d="M120 42H168" class="d-line" marker-end="url(#ar12)"/><path d="M310 32H358" class="d-line" marker-end="url(#ar12)"/><path d="M310 52H358 " class="d-line" marker-end="url(#ar12)"/>
        <path d="M240 64V108" class="d-line" marker-end="url(#ar12)"/><path d="M310 130H358" class="d-line" marker-end="url(#ar12)"/><path d="M435 110V46" class="d-line" marker-end="url(#ar12)"/>
        <path d="M510 130H558" class="d-line" marker-end="url(#ar12)"/><path d="M310 42Q540 0 558 40" class="d-line" marker-end="url(#ar12)"/>
        <text x="240" y="180" class="d-small" text-anchor="middle">events + predictions + features (logged)</text>
      </svg>
    </figure>
    <ul class="tight">
      <li>שירות scoring stateless, שולף features ב-batch GET מ-Redis, מריץ את המודל, ומחזיר ציון. <b>Timeout</b> לשליפה עם ערכי ברירת מחדל; אם המודל לא זמין, <b>fallback</b> לכללים. התשלום לא נופל בגלל ML.</li>
      <li>שלושה ספים: מעל 0.95 חסימה; 0.6–0.95 אימות נוסף (3DS/OTP) או בדיקה ידנית; מתחת מאשרים.</li>
      <li><b>בדיקה ידנית כ-Temporal workflow</b>: יצירת case, הקפאת העסקה, המתנה ל-<b>signal</b> מהאנליסט עם timer של 24 שעות (אחריו: escalation או החלטה אוטומטית), ובסוף activities של שחרור או ביטול והודעה ללקוח. ה-label של האנליסט נשלח לקפקא לאימון הבא.</li>
      <li>כל החלטה נרשמת לקפקא עם ה-features וגרסת המודל ⇒ join עם chargebacks כשיגיעו ⇒ אימון בלי skew.</li>
    </ul>
    <h4>8. ניטור ו-iteration</h4>
    <p>Latency ו-fallback rate; התפלגות ציונים ושיעור חסימות לפי שעה (קפיצה = באג או מתקפה); drift ב-features; precision שבועי מהבדיקות הידניות; recall אחרי שה-chargebacks מגיעים. <b>הונאה היא בעיה אדברסרית</b>: הרמאים מסתגלים, ולכן retraining תכוף וחוקים מהירים לתגובה למתקפה חדשה.</p>
  </div>
  <div data-ex="cost"></div>

  <h2>דוגמה 2: מערכת המלצות / פיד</h2>
  <div class="concept">
    <p><b>מטרה</b>: engagement ארוך טווח (לא רק קליקים, שמובילים ל-clickbait). מיליוני פריטים, עשרות מיליוני משתמשים, latency של 200ms לדף.</p>
    <p><b>ארכיטקטורה של משפך (funnel)</b>, כי אי אפשר להריץ מודל כבד על מיליוני פריטים לכל בקשה:</p>
    <ol class="tight">
      <li><b>Candidate generation</b> (מיליונים ← מאות): כמה מקורות במקביל: <b>two-tower</b> (מגדל משתמש ומגדל פריט ⇒ embeddings; ANN על ה-embeddings של הפריטים), collaborative filtering, פופולרי, "עוד מאותו יוצר". מהיר וזול, recall גבוה.</li>
      <li><b>Ranking</b> (מאות ← עשרות): מודל כבד יותר (GBDT או DNN) עם features עשירים של משתמש×פריט×הקשר. חוזה כמה מטרות (קליק, זמן צפייה, לייק) ומשקלל (multi-task).</li>
      <li><b>Re-ranking</b>: גיוון, הסרת פריטים שנצפו, חוקים עסקיים, fairness, ערבוב תוכן חדש (exploration).</li>
    </ol>
    <ul class="tight">
      <li><b>Cold start</b>: משתמש חדש: פופולרי לפי מדינה/גיל, onboarding ("מה מעניין אותך"), features של הסשן. פריט חדש: features של תוכן (embedding של טקסט/תמונה) במקום היסטוריית אינטראקציות.</li>
      <li><b>Logging</b>: כל impression (גם מה שלא נלחץ!) עם המיקום שלו ⇒ Kafka ⇒ labels. <b>Position bias</b>: פריט במקום 1 נלחץ יותר בגלל המיקום; מתקנים עם position כ-feature באימון (וקבוע באינפרנס) או inverse propensity.</li>
      <li><b>הערכה</b>: offline: recall@k לשלב ה-candidates, NDCG ל-ranking. Online: A/B על זמן צפייה, retention.</li>
      <li><b>Infra</b>: embeddings של פריטים מחושבים ב-batch ונכנסים לאינדקס ANN; embedding של המשתמש בזמן אמת או מ-cache; features ב-feature store; Temporal ל-pipeline היומי של אימון ← בנייה מחדש של האינדקס ← החלפה אטומית.</li>
    </ul>
  </div>

  <h2>דוגמה 3: עוזר תמיכה מבוסס LLM (RAG)</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Ingestion</b>: מסמכי עזרה ותיקים פתורים ⇒ ניקוי ⇒ <b>chunking</b> (לפי מבנה, 300–800 טוקנים עם חפיפה) ⇒ embeddings ⇒ vector DB, עם metadata (מוצר, שפה, תאריך). עדכון מונחה אירועים (Kafka/CDC) או workflow מתוזמן.</li>
      <li><b>Retrieval</b>: hybrid (BM25 + vectors), סינון לפי metadata והרשאות, ואז <b>reranker</b> (cross-encoder) על ה-top 50.</li>
      <li><b>Generation</b>: prompt עם ה-chunks והוראה לענות רק מהם ולצטט. streaming לחוויה.</li>
      <li><b>הערכה</b>: golden set של שאלות ותשובות; מדדי retrieval (recall@k); נכונות ו-faithfulness (האם התשובה נתמכת במקורות) עם LLM-as-judge שמכויל מול תיוג אנושי; ובייצור: שיעור הסלמה לנציג, משוב משתמשים.</li>
      <li><b>Production</b>: cache לשאלות חוזרות, rate limits ו-retries מול ה-API של המודל, fallback לנציג, guardrails (PII, prompt injection), עלות לשיחה. אם יש tools ופעולות (החזר כספי), להריץ את ה-agent כ-<b>Temporal workflow</b>: כל קריאה למודל ול-tool היא activity עם retries, ואישור אנושי לפעולות רגישות כ-signal.</li>
    </ul>
  </div>

  <h2>ML Coding: ארבעה מימושים שכדאי לדעת לכתוב מאפס</h2>
  <div class="concept">
    <p>בהרבה ראיונות ML Engineer יש סבב קוד: "ממש X ב-NumPy". בודקים vectorization, shapes ויציבות נומרית. כתוב כל אחד מאלה פעם או פעמיים בלי להסתכל.</p>
    <h4>1. Softmax יציב ו-cross-entropy</h4>
    <p>\(e^{z}\) עם \(z = 1000\) הוא overflow. מכיוון ש-\(\text{softmax}(z) = \text{softmax}(z - c)\) לכל קבוע \(c\), מחסרים את המקסימום לפני ה-exp. ל-loss משתמשים ב-<b>log-sum-exp</b> ישירות, בלי לחשב \(\log\) של הסתברות שיכולה להיות 0:</p>
    <div class="math">\[ \log \text{softmax}(z)_i = z_i - m - \log\sum_j e^{z_j - m}, \qquad m = \max_j z_j \]</div>
  </div>
  <pre><code>def softmax(z):                       <span class="c"># z: (N, K)</span>
    z = z - z.max(axis=1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=1, keepdims=True)

def cross_entropy(z, y):              <span class="c"># y: (N,) class indices</span>
    z = z - z.max(axis=1, keepdims=True)
    log_p = z - np.log(np.exp(z).sum(axis=1, keepdims=True))
    return -log_p[np.arange(len(y)), y].mean()</code></pre>

  <h4>2. Linear regression עם gradient descent</h4>
  <pre><code>def fit_linreg(X, y, lr=0.1, epochs=500):
    n, d = X.shape
    w, b = np.zeros(d), 0.0
    for _ in range(epochs):
        err = X @ w + b - y                <span class="c"># (n,)</span>
        w -= lr * (2 / n) * (X.T @ err)    <span class="c"># dL/dw of mean squared error</span>
        b -= lr * (2 / n) * err.sum()
    return w, b</code></pre>

  <h4>3. Logistic regression</h4>
  <pre><code>def sigmoid(z):
    return 1 / (1 + np.exp(-np.clip(z, -30, 30)))

def fit_logreg(X, y, lr=0.1, epochs=1000, l2=0.0):
    n, d = X.shape
    w, b = np.zeros(d), 0.0
    for _ in range(epochs):
        p = sigmoid(X @ w + b)
        g = p - y                          <span class="c"># the "error × input" gradient from chapter 2</span>
        w -= lr * (X.T @ g / n + l2 * w)
        b -= lr * g.mean()
    return w, b</code></pre>

  <h4>4. K-Means</h4>
  <pre><code>def kmeans(X, k, iters=100, seed=0):
    rng = np.random.default_rng(seed)
    C = X[rng.choice(len(X), k, replace=False)]           <span class="c"># (k, d)</span>
    for _ in range(iters):
        <span class="c"># squared distances (n, k) by broadcasting: (n,1,d) - (1,k,d)</span>
        D = ((X[:, None, :] - C[None, :, :]) ** 2).sum(axis=2)
        labels = D.argmin(axis=1)
        newC = np.array([X[labels == j].mean(axis=0) if np.any(labels == j) else C[j]
                         for j in range(k)])
        if np.allclose(newC, C):
            break
        C = newC
    return C, labels</code></pre>
  <div class="note interview"><b>בראיון:</b> אחרי שהקוד עובד, הם ישאלו על סיבוכיות (k-means: \(O(nkd)\) לאיטרציה), על זיכרון (מטריצת המרחקים \(n\times k\); לנתונים גדולים מחשבים ב-chunks או עם \(\|x\|^2 - 2x\cdot c + \|c\|^2\)), ועל מקרי קצה (אשכול ריק, features בסקאלות שונות). תגיד את זה לפני שהם שואלים.</div>

  <h2>איך להציג את הרקע שלך</h2>
  <div class="concept">
    <p>אתה לא "מפתח שרוצה לעבור ל-ML". אתה בדיוק הפרופיל שחסר לרוב הצוותים:</p>
    <ul class="tight">
      <li><b>Full Stack</b>: יודע לבנות שירותים אמיתיים, APIs, DB, ניטור, CI/CD, ולחשוב על המשתמש. רוב המודלים נכשלים בדרך לייצור, לא במחברת. תן דוגמה קונקרטית של מערכת שבנית ומה היה הסקייל.</li>
      <li><b>הנדסת חשמל</b>: מתמטיקה, אותות, הסתברות ואופטימיזציה הם לא חדשים לך. קונבולוציה, פילטרים, רעש ו-SNR, מערכות דינמיות ויציבות. השתמש באנלוגיות האלה בראיון; הן מראות הבנה עמוקה.</li>
      <li><b>פרויקט ML אחד מקצה לקצה</b> שווה יותר מעשרה קורסים. אם אין לך, בנה אחד לפני הראיון: נתונים אמיתיים ← מודל ← API ← Docker ← ניטור בסיסי. תוכל לדבר על כל החלטה.</li>
    </ul>
    <div class="note interview"><b>שאלות התנהגותיות</b>: הכן 4–5 סיפורים במבנה <b>STAR</b> (Situation, Task, Action, Result, עם מספרים): תקלה בייצור שפתרת, החלטה טכנית שנויה במחלוקת, משהו שלמדת מהר, פרויקט שנכשל ומה למדת, השפעה על צוות אחר.</div>
  </div>

  <h2>צ׳קליסט לפני הראיון</h2>
  <div class="concept">
    <ul class="tight">
      <li>☐ לגזור בעל פה: gradient של logistic regression, softmax + cross-entropy.</li>
      <li>☐ להסביר בדקה: bias-variance, regularization, precision/recall, ROC מול PR, data leakage.</li>
      <li>☐ לממש ב-NumPy בלי לחפש: linear regression עם GD, k-means, softmax יציב, cosine similarity.</li>
      <li>☐ להסביר Transformer ו-attention, ולחשב זיכרון של מודל.</li>
      <li>☐ לצייר ארכיטקטורת serving עם feature store, Kafka וניטור.</li>
      <li>☐ Kafka: partitions, consumer groups, ordering, acks/ISR, delivery semantics.</li>
      <li>☐ Temporal: workflow מול activity, replay ודטרמיניזם, retries ו-idempotency, signals.</li>
      <li>☐ לעבור על <a href="#mock">הראיון המדומה</a> עד שכל השאלות ב"ידעתי", ולעבור את <a href="#exam">המבחן המסכם</a> מעל 12/15.</li>
      <li>☐ להכין 2–3 שאלות למראיין: "איך נראה ה-path של מודל מניסוי לייצור אצלכם?", "איך אתם מנטרים מודלים?", "מה החלוקה בין ML Engineers ל-Data Scientists?".</li>
    </ul>
  </div>
  `,
  exercises: {
    cost: {
      title: "בחירת סף לפי עלות",
      task: String.raw`<p>על מיליון עסקאות. סף A: 200 הונאות מפוספסות ו-5,000 חסימות שווא. סף B: 120 הונאות מפוספסות ו-15,000 חסימות שווא. הונאה מפוספסת עולה $300, חסימת שווא עולה $5. מה העלות הכוללת של הסף <b>הזול</b> מבין השניים, בדולרים?</p>`,
      answer: 85000, tol: 0, placeholder: "מספר",
      solution: String.raw`<p>A: \(200\times300 + 5{,}000\times5 = 60{,}000 + 25{,}000 = \$85{,}000\).<br>B: \(120\times300 + 15{,}000\times5 = 36{,}000 + 75{,}000 = \$111{,}000\).</p><p>A זול יותר, למרות ש-B "תופס יותר הונאות" (recall גבוה יותר). ואם עלות חסימת שווא כוללת לקוח שנוטש, ההפרש גדל עוד יותר. זו הסיבה לבחור סף לפי עלות ולא לפי מדד.</p>`,
    },
  },
  quiz: [
    { q: "מה הדבר הראשון לעשות בראיון ML system design?",
      o: ["לבחור ארכיטקטורת רשת", "להבהיר את המטרה העסקית, המדד והאילוצים", "לצייר את ה-database schema", "לבחור ענן"], a: 1,
      why: "בלי להבין מה מנסים לשפר ובאילו אילוצים (latency, סקייל, labels), כל בחירה טכנית היא ניחוש." },
    { q: "למה מערכות המלצה בנויות כמשפך (candidates ← ranking ← re-ranking)?",
      o: ["כי כך קל יותר לפצל את הקוד בין צוותים", "כי מודל אחד לא יכול ללמוד גם משתמשים וגם פריטים", "כי אי אפשר להריץ מודל כבד על מיליוני פריטים בכל בקשה", "כדי לחסוך באחסון של embeddings"], a: 2,
      why: "טרייד-אוף בין recall ועלות. Two-tower + ANN מצמצמים ממיליונים למאות במילי-שניות, ואז ranker כבד על המאות." },
    { q: "במערכת הונאות, ה-labels (chargebacks) מגיעים אחרי 60 יום. מה ההשלכה העיקרית?",
      o: ["אי אפשר לאמן מודל עד שכל ה-labels מגיעים", "צריך לאמן מחדש כל יום כדי לפצות", "ניטור ביצועים אמיתי מתעכב; צריך מדדי proxy", "אין השלכה, כי ה-labels מגיעים בסוף"], a: 2,
      why: "Label delay. בינתיים מנטרים התפלגות תחזיות ו-features, ומשתמשים בתיוג של אנליסטים כ-label מהיר." },
    { q: "שירות ה-features לא עונה בזמן בתוך זרימת התשלום. מה הנכון?",
      o: ["להחזיר שגיאה ולבטל את התשלום ליתר ביטחון", "לחכות עד שיענה, כי ההחלטה חשובה", "לאשר תמיד ולבדוק את העסקה בדיעבד", "timeout עם ערכי ברירת מחדל או fallback לכללים"], a: 3,
      why: "מערכת ML לא אמורה להפיל את המוצר. degraded mode עם חוקים והתרעה לצוות." },
    { q: "ב-RAG, מה ה-reranker מוסיף אחרי חיפוש וקטורי?",
      o: ["מודל מדויק יותר שמדרג מחדש מעט מועמדים", "הוא יוצר embeddings טובים יותר למסמכים", "הוא מקצר את התשובה כדי לחסוך טוקנים", "הוא מסנן מסמכים לפי הרשאות המשתמש"], a: 0,
      why: "Bi-encoder (embeddings) מהיר אבל גס. Cross-encoder רואה את השאלה והמסמך יחד, מדויק יותר ויקר, ולכן רק על ה-top-k." },
  ],
  open: [
    { q: "תכנן מערכת לזיהוי הונאות בזמן אמת בתשלומים.",
      a: String.raw`<p>(ראה דוגמה 1 בפרק.) נקודות שחייבות להופיע: מטרה בדולרים, latency של ~100ms בתוך זרימת התשלום, label delay ו-selective labels, velocity features מ-Kafka + Flink ל-online store, GBDT עם class weights, split לפי זמן ו-PR-AUC, ספים לפי עלות (חסימה / אימות / בדיקה ידנית), fallback לכללים, בדיקה ידנית כ-workflow עם signal, logging של features ותחזיות, וניטור לבעיה אדברסרית.</p>` },
    { q: "תכנן מערכת המלצות לפיד של אפליקציה עם 50M משתמשים.",
      a: String.raw`<p>(ראה דוגמה 2.) מטרה: engagement ארוך טווח. משפך: candidate generation (two-tower + ANN, CF, פופולרי) ← ranking (multi-task) ← re-ranking (גיוון, חוקים, exploration). Cold start, position bias, logging של impressions דרך Kafka, offline (recall@k, NDCG) ו-online (A/B על retention). Infra: embeddings ב-batch, אינדקס ANN שנבנה מחדש ומוחלף אטומית, feature store, pipeline יומי.</p>` },
    { q: "ספר על פרויקט שבנית מקצה לקצה. מה היית עושה אחרת היום?",
      a: String.raw`<p>אין תשובה לדוגמה. מבנה מומלץ:</p>
      <ul class="tight"><li><b>הבעיה והמדד</b>: למה זה היה חשוב, ואיך מדדתם הצלחה.</li>
      <li><b>הארכיטקטורה</b>: ציור מהיר, מה הסקייל.</li>
      <li><b>החלטה קשה אחת</b> עם הטרייד-אוף שלה.</li>
      <li><b>משהו שהשתבש בייצור</b> ואיך מצאת ותיקנת.</li>
      <li><b>תוצאה במספרים</b>.</li>
      <li><b>מה היית עושה אחרת</b>: מראה בגרות. למשל "הייתי מוסיף logging של features מהיום הראשון" או "הייתי מתחיל מ-baseline פשוט יותר".</li></ul>
      <p>כ-Full Stack, אפשר לבחור פרויקט לא-ML ולהראות את אותן יכולות: סקייל, ניטור, אמינות, ואיך הם מתורגמים למערכות ML.</p>` },
  ],
});
