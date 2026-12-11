/* Chapter 8: MLOps / ML systems in production */
G.chapter({
  id: "mlops",
  group: "ml",
  title: "MLOps: מודלים בייצור",
  sub: "Feature store, training-serving skew, דפוסי serving, פריסה, ניטור drift ו-retraining",
  main: true,
  intro: String.raw`זה הפרק שבו הרקע שלך כמפתח Full Stack הוא יתרון. ML Engineer לא נמדד על AUC אלא על מודל שרץ בייצור, יציב, מנוטר, וניתן לעדכון. רק כ-10% מהקוד במערכת ML הוא המודל עצמו.`,
  html: String.raw`
  <h2>מחזור החיים של מודל</h2>
  <figure class="diagram">
    <svg viewBox="0 0 720 250" role="img" aria-label="ארכיטקטורת מערכת ML" direction="ltr">
      <defs><marker id="ar8" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--ink-soft)"/></marker></defs>
      <rect x="10" y="20" width="120" height="50" rx="10" class="d-box"/><text x="70" y="42" class="d-label" text-anchor="middle">App / DB</text><text x="70" y="60" class="d-small" text-anchor="middle">events, CDC</text>
      <rect x="170" y="20" width="110" height="50" rx="10" class="d-warm"/><text x="225" y="50" class="d-label" text-anchor="middle">Kafka</text>
      <rect x="320" y="20" width="140" height="50" rx="10" class="d-box"/><text x="390" y="42" class="d-label" text-anchor="middle">Stream proc.</text><text x="390" y="60" class="d-small" text-anchor="middle">Flink / Spark</text>
      <rect x="500" y="10" width="210" height="70" rx="10" class="d-acc"/><text x="605" y="34" class="d-label" text-anchor="middle">Feature Store</text><text x="605" y="54" class="d-small" text-anchor="middle">online: Redis (ms)</text><text x="605" y="70" class="d-small" text-anchor="middle">offline: Parquet / warehouse</text>
      <rect x="320" y="120" width="140" height="50" rx="10" class="d-cool"/><text x="390" y="142" class="d-label" text-anchor="middle">Training</text><text x="390" y="160" class="d-small" text-anchor="middle">pipeline (Temporal)</text>
      <rect x="170" y="120" width="110" height="50" rx="10" class="d-box"/><text x="225" y="142" class="d-label" text-anchor="middle">Registry</text><text x="225" y="160" class="d-small" text-anchor="middle">MLflow</text>
      <rect x="500" y="120" width="210" height="50" rx="10" class="d-ok"/><text x="605" y="142" class="d-label" text-anchor="middle">Model Serving</text><text x="605" y="160" class="d-small" text-anchor="middle">API · canary · autoscale</text>
      <rect x="320" y="200" width="390" height="40" rx="10" class="d-box"/><text x="515" y="225" class="d-label" text-anchor="middle">Monitoring: latency · drift · business KPIs</text>
      <path d="M130 45H168" class="d-line" marker-end="url(#ar8)"/><path d="M280 45H318" class="d-line" marker-end="url(#ar8)"/><path d="M460 45H498" class="d-line" marker-end="url(#ar8)"/>
      <path d="M560 80V100H420V118" class="d-line" marker-end="url(#ar8)"/><path d="M320 145H282" class="d-line" marker-end="url(#ar8)"/>
      <path d="M650 80V118" class="d-line" marker-end="url(#ar8)"/>
      <path d="M605 170V198" class="d-line" marker-end="url(#ar8)"/>
      <path d="M320 220H60V72" class="d-line" stroke-dasharray="5 4" marker-end="url(#ar8)"/>
      <path d="M225 170V185H560V172" class="d-line" marker-end="url(#ar8)"/>
    </svg>
    <figcaption>הזרימה: אירועים ← Kafka ← חישוב features ← feature store משמש גם לאימון (offline) וגם להגשה (online) ← מודל מאומן נרשם ב-registry ונפרס ← ניטור, ומשוב (labels) חוזר לנתונים.</figcaption>
  </figure>

  <h2>Training-Serving Skew ו-Feature Store</h2>
  <div class="concept">
    <p><b>Skew</b> = המודל רואה בייצור נתונים שונים ממה שראה באימון. הסיבה הנפוצה: שני מימושים שונים של אותו feature. באימון ב-SQL על ה-warehouse, ובייצור ב-Python בתוך השירות. הבדל קטן (timezone, טיפול ב-null, חלון של 7 ימים מול 7×24 שעות) ⇒ ביצועים גרועים בשקט.</p>
    <p><b>Feature store</b> (Feast, Tecton, Databricks, Vertex) פותר את זה: הגדרה אחת של feature, שני מאגרים:</p>
    <ul class="tight">
      <li><b>Offline store</b>: היסטוריה מלאה, לאימון. תומך ב-<b>point-in-time join</b>: "מה היה הערך של ה-feature ברגע האירוע", בלי לדלוף מהעתיד.</li>
      <li><b>Online store</b>: הערך העדכני בלבד, ב-key-value מהיר (Redis, DynamoDB), לקריאה במילי-שניות בזמן תחזית.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> פתרון זול יותר שגם עובד: <b>לרשום (log) את ה-features בזמן ההגשה</b> ולאמן עליהם. כך מה שהמודל ראה בייצור הוא בדיוק מה שהוא לומד עליו.</div>
  </div>

  <h2>דפוסי Serving</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>דפוס</th><th>מתי</th><th>דוגמה</th><th>אתגרים</th></tr></thead>
    <tbody>
      <tr><td><b>Batch</b></td><td>התחזית לא צריכה להיות עדכנית לשנייה</td><td>המלצות יומיות, scoring של לקוחות לנטישה. Spark job כל לילה ← טבלה / Redis</td><td>תחזיות "מעופשות", חישוב למשתמשים שלא יגיעו</td></tr>
      <tr><td><b>Online (sync)</b></td><td>תלוי בהקשר של הבקשה</td><td>הונאה בזמן תשלום, חיפוש. REST/gRPC עם תקציב latency</td><td>p99 latency, autoscaling, cold start, GPU יקר</td></tr>
      <tr><td><b>Streaming (async)</b></td><td>תגובה לאירועים תוך שניות</td><td>צרכן Kafka שמסמן עסקאות חשודות ומפרסם ל-topic אחר</td><td>ordering, exactly-once, backpressure</td></tr>
      <tr><td><b>Edge / on-device</b></td><td>פרטיות, offline, latency אפסי</td><td>מקלדת בטלפון, מצלמה</td><td>גודל מודל, עדכונים</td></tr>
    </tbody>
  </table></div>
  <div class="concept">
    <h3>שרת מודלים</h3>
    <ul class="tight">
      <li>מודל קטן (sklearn, XGBoost): אפשר ישירות בתוך שירות FastAPI. טוען פעם אחת בעלייה, לא בכל בקשה!</li>
      <li>מודלים כבדים / GPU: <b>Triton</b>, <b>TorchServe</b>, <b>KServe</b>, <b>BentoML</b>, <b>Ray Serve</b>, ול-LLM: <b>vLLM</b>. מספקים <b>dynamic batching</b> (מאגדים בקשות שמגיעות יחד לקריאה אחת ל-GPU), ניהול גרסאות ומדדים.</li>
      <li>Latency budget: נניח 100ms סה"כ. רשת 10, שליפת features 15, מודל 30, לוגיקה עסקית 10. כל רכיב מקבל תקציב, ומודדים <b>p99</b>, לא ממוצע.</li>
      <li>Fallback: אם המודל לא עונה בזמן, החזר ברירת מחדל (תוצאה פופולרית, חוק פשוט). מערכת ML לא אמורה להפיל את המוצר.</li>
    </ul>
  </div>
  <div data-ex="batch"></div>

  <h2>פריסה בטוחה</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Shadow</b>: המודל החדש מקבל את אותה תנועה, התחזיות נרשמות אבל לא משמשות. בודקים latency, שגיאות, והתפלגות תחזיות מול הישן. אפס סיכון למשתמש.</li>
      <li><b>Canary</b>: 1% ← 5% ← 25% ← 100%, עם rollback אוטומטי אם מדדים מתדרדרים.</li>
      <li><b>Blue-green</b>: שתי סביבות, מחליפים תנועה בבת אחת, rollback מיידי.</li>
      <li><b>A/B test</b>: מטרתו למדוד השפעה עסקית, לא רק יציבות. (פרק 3.)</li>
      <li><b>Multi-armed bandit</b>: מעביר תנועה בהדרגה לגרסה המנצחת תוך כדי הניסוי.</li>
    </ul>
    <p><b>Model registry</b> (MLflow, W&amp;B, SageMaker): כל מודל עם גרסה, הנתונים והקוד שיצרו אותו (git sha, dataset version), מדדים, ושלב (staging/production). <b>Reproducibility</b>: לנעול seed, גרסאות ספריות, snapshot של הנתונים (DVC, Delta Lake time travel).</p>
  </div>

  <h2>ניטור</h2>
  <div class="concept">
    <p>מודל לא "נשבר" עם exception. הוא פשוט מתחיל לטעות בשקט. לכן מנטרים בארבע שכבות:</p>
    <ol class="tight">
      <li><b>מערכת</b>: latency (p50/p95/p99), throughput, errors, GPU/CPU/memory. כמו כל שירות.</li>
      <li><b>נתונים (input)</b>: ערכים חסרים, טווחים, schema, <b>data drift</b>: התפלגות ה-features השתנתה (\(P(X)\)). מדדים: PSI, KS test, KL/JS divergence.</li>
      <li><b>תחזיות (output)</b>: prediction drift. אם פתאום 30% מהעסקאות מסומנות במקום 2%, משהו קרה.</li>
      <li><b>ביצועים</b>: כשה-labels מגיעים (לפעמים אחרי שבועות, למשל chargeback), מחשבים precision/recall אמיתיים. <b>Concept drift</b>: הקשר בין X ל-y השתנה (\(P(y\mid X)\)): הרמאים שינו שיטה.</li>
    </ol>
    <div class="math">\[ \text{PSI} = \sum_{\text{bins}} (a_i - e_i)\ln\frac{a_i}{e_i} \qquad (<0.1\ \text{יציב},\ 0.1\text{–}0.25\ \text{לבדוק},\ >0.25\ \text{שינוי משמעותי}) \]</div>
    <p><b>Retraining</b>: לפי לוח זמנים (שבועי), לפי טריגר (drift או ירידה בביצועים), או online learning. לפני החלפה: השוואה אוטומטית מול המודל הנוכחי על אותו test set עדכני.</p>
    <div class="note trap"><b>Feedback loops:</b> מודל המלצות מציג רק מה שהוא כבר חושב שטוב, ומקבל labels רק עליהם. לאורך זמן הוא מתכנס ומצמצם. פתרונות: exploration (אחוז קטן של המלצות אקראיות), ורישום הסתברות ההצגה לצורך תיקון (inverse propensity).</div>
  </div>
  <div data-ex="psi"></div>

  <h2>Pipelines ותזמור</h2>
  <div class="concept">
    <p>אימון בייצור הוא pipeline רב-שלבי: שליפת נתונים ← validation (Great Expectations) ← features ← אימון (לפעמים שעות על GPU) ← evaluation ← השוואה למודל הנוכחי ← רישום ← פריסה. כל שלב יכול להיכשל, וחלקם ארוכים ויקרים.</p>
    <p>כלים: <b>Airflow</b> (DAGs מתוזמנים, נפוץ ל-ETL), <b>Kubeflow / Vertex / SageMaker Pipelines</b>, <b>Dagster</b>, <b>Prefect</b>, ו-<b>Temporal</b> כשצריך durability אמיתית, retries חכמים, המתנה לאישור אנושי ותהליכים ארוכים (פרק 11).</p>
    <div class="note interview"><b>בראיון:</b> מראיינים אוהבים את המשפט "ML הוא קודם כל בעיית נתונים". ספר על בדיקות נתונים (schema, טווחים, אחוז nulls) לפני אימון, כמו שאתה כותב בדיקות לקוד.</div>
  </div>
  `,
  exercises: {
    batch: {
      title: "Batch inference: כמה זמן?",
      task: String.raw`<p>צריך לחשב המלצות ל-36 מיליון משתמשים כל לילה. worker אחד מעבד 1,500 משתמשים בשנייה. יש 8 workers. כמה <b>דקות</b> ייקח ה-job?</p>`,
      answer: 50, tol: 0.01, placeholder: "דקות",
      solution: String.raw`<p>\(36{,}000{,}000 / (1{,}500\times8) = 3{,}000\) שניות = <b>50 דקות</b>. אם החלון הוא שעה, אין הרבה מרווח לכשלים וריצה חוזרת. צריך עוד workers, או לחשב רק למשתמשים פעילים.</p>`,
    },
    psi: {
      title: "PSI",
      task: String.raw`<p>feature בינארי: באימון 50% / 50%. השבוע בייצור 70% / 30%. מה ה-PSI? (ln)</p>`,
      answer: 0.2 * Math.log(1.4) + 0.2 * Math.log(0.5 / 0.3), tol: 0.01,
      hint: String.raw`<p>\((0.7-0.5)\ln\frac{0.7}{0.5} + (0.3-0.5)\ln\frac{0.3}{0.5}\)</p>`,
      solution: String.raw`<p>\(0.2\ln1.4 + (-0.2)\ln0.6 = 0.067 + 0.102 \approx 0.17\). בטווח "לבדוק": כדאי לבדוק מה השתנה (מקור נתונים? שינוי מוצר? באג ב-pipeline?) ואם הביצועים נפגעו.</p>`,
    },
  },
  quiz: [
    { q: "מה זה training-serving skew?",
      o: ["כשהמודל איטי מדי בייצור ביחס לאימון", "כשאין מספיק נתוני אימון לכל ה-segments", "כשה-features בייצור מחושבים אחרת מבאימון", "כשה-learning rate באימון גבוה מדי"], a: 2,
      why: "הסיבה הנפוצה: שני מימושים שונים של אותו feature. Feature store או logging של features בזמן ההגשה פותרים." },
    { q: "מה התפקיד של online store ב-feature store?",
      o: ["לספק ערכי features עדכניים במהירות בזמן תחזית", "לשמור את כל ההיסטוריה עם timestamps לאימון", "לאמן מודלים קרוב לנתונים כדי לחסוך העברות", "לנטר drift בהשוואה בין אימון לייצור"], a: 0,
      why: "Online = key-value מהיר (Redis/DynamoDB) עם הערך האחרון. Offline = היסטוריה מלאה לאימון ול-point-in-time joins." },
    { q: "רוצים לבדוק מודל חדש בייצור בלי שום השפעה על משתמשים. איזה דפוס?",
      o: ["Canary על 1% מהתנועה", "Shadow deployment", "Blue-green עם החלפה מיידית", "A/B test על קבוצה קטנה"], a: 1,
      why: "ב-shadow המודל מקבל תנועה אמיתית אבל התחזיות שלו רק נרשמות. Canary ו-A/B כן משפיעים על חלק מהמשתמשים." },
    { q: "שיטות הונאה השתנו, ולכן אותם features מנבאים עכשיו label שונה. איך קוראים לזה?",
      o: ["Data drift", "Label leakage", "Covariate shift", "Concept drift"], a: 3,
      why: "Concept drift = P(y|X) השתנה. Data drift / covariate shift = P(X) השתנה. אפשר לזהות את הראשון רק כשיש labels." },
    { q: "למה מודדים p99 latency ולא ממוצע?",
      o: ["כי הממוצע מסתיר את הזנב, ורוב המשתמשים פוגשים אותו", "כי p99 תמיד נמוך מהממוצע ולכן מחמיא יותר", "כי ממוצע לא ניתן לחישוב על זרם בקשות", "כי SLA מוגדר תמיד על הבקשה האיטית ביותר"], a: 0,
      why: "דף שמבצע 50 קריאות פוגש את ה-p99 בסבירות של כ-40%. הממוצע יכול להיות 20ms כשהזנב 2 שניות." },
    { q: "מה ה-dynamic batching ב-model server עושה?",
      o: ["מאמן את המודל על הבקשות בזמן ההגשה", "מגדיל אוטומטית את ה-batch size באימון", "מאגד בקשות קרובות בזמן לקריאה אחת ל-GPU", "שומר תחזיות ב-cache לפי batch של בקשות"], a: 2,
      why: "GPU יעיל על batches. מחכים כמה מילי-שניות לאסוף בקשות. טרייד-אוף: throughput מול latency." },
  ],
  open: [
    { q: "המודל בייצור התחיל להחזיר תחזיות גרועות. איך אתה מתחקר?",
      a: String.raw`<ol class="tight"><li><b>מה השתנה?</b> פריסה של קוד או מודל, שינוי ב-pipeline נתונים, שינוי במוצר, עונתיות. להשוות לציר הזמן.</li>
      <li><b>מערכת</b>: errors, timeouts, fallbacks שהופעלו. אולי המודל לא באמת רץ.</li>
      <li><b>Input</b>: features עם nulls או ברירות מחדל (שירות feature נפל?), שינוי schema או יחידות, drift מול התפלגות האימון.</li>
      <li><b>Output</b>: התפלגות התחזיות מול שבוע שעבר.</li>
      <li><b>Segments</b>: האם זה בכל מקום או רק ב-segment מסוים (מדינה, פלטפורמה, גרסת אפליקציה).</li>
      <li><b>טיפול</b>: rollback לגרסה קודמת אם זה קוד; תיקון ה-pipeline; retrain על נתונים עדכניים אם זה drift אמיתי. ואז: התרעה שהייתה תופסת את זה מוקדם יותר.</li></ol>` },
    { q: "Batch או online inference למערכת המלצות של חנות אונליין?",
      a: String.raw`<p>בדרך כלל <b>היברידי</b>. Batch בלילה מחשב candidates לכל משתמש (מאות פריטים) ושומר ב-Redis: זול, ואפשר להריץ מודל כבד.</p>
      <p>Online בזמן הבקשה: <b>ranking</b> קל של ה-candidates עם הקשר עדכני (מה המשתמש ראה בסשן הזה, מכשיר, שעה), עם תקציב של עשרות מילי-שניות.</p>
      <p>למשתמשים חדשים (cold start): פופולרי לפי קטגוריה או מיקום, ו-features מהסשן. features של הסשן מגיעים מ-stream (Kafka) ל-online store.</p>` },
    { q: "איך היית בונה CI/CD למודלים?",
      a: String.raw`<ul class="tight"><li><b>CI לקוד</b>: unit tests ל-feature transformations (הכי הרבה באגים שם), בדיקות schema, lint, ובדיקת "smoke train" על דגימה קטנה.</li>
      <li><b>CT (continuous training)</b>: pipeline שמאמן לפי טריגר, עם data validation בכניסה.</li>
      <li><b>Evaluation gate</b>: המודל החדש חייב לעבור את הנוכחי על test set עדכני ועל segments קריטיים, ולעמוד ב-latency ובגודל.</li>
      <li><b>CD</b>: רישום ב-registry ← shadow ← canary עם rollback אוטומטי ← 100%.</li>
      <li>הכול מגורסא: קוד, נתונים, קונפיגורציה, מודל. כל תחזית בייצור יודעת מאיזו גרסת מודל יצאה.</li></ul>` },
  ],
});
