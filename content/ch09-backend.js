/* Chapter 9: Backend systems at scale */
G.chapter({
  id: "backend",
  group: "sys",
  title: "מערכות Backend בסקייל",
  sub: "Scaling, Load balancing, Caching, Replication, Sharding, CAP, Idempotency, Resilience ו-Observability",
  main: true,
  intro: String.raw`כ-Full Stack אתה כבר מכיר REST, DB ו-cache. כאן עוברים מ"אפליקציה שעובדת" ל"מערכת שעובדת עם פי 1,000 תנועה, כששרתים נופלים באמצע". אלה המושגים והטרייד-אופים שעולים בכל ראיון system design.`,
  html: String.raw`
  <h2>הערכות גסות (Back of the envelope)</h2>
  <div class="concept">
    <p>כל ראיון system design מתחיל בהערכת סדרי גודל. מספרים ששווה לזכור:</p>
    <div class="table-wrap"><table>
      <thead><tr><th>פעולה</th><th>זמן בערך</th></tr></thead>
      <tbody>
        <tr><td>גישה ל-RAM</td><td>100 ns</td></tr>
        <tr><td>קריאת 1MB רציף מ-RAM</td><td>~10–50 µs</td></tr>
        <tr><td>קריאה אקראית מ-SSD</td><td>~100 µs</td></tr>
        <tr><td>Round trip באותו data center</td><td>~0.5 ms</td></tr>
        <tr><td>GET מ-Redis דרך הרשת</td><td>~1 ms</td></tr>
        <tr><td>שאילתה פשוטה עם אינדקס ב-Postgres</td><td>1–10 ms</td></tr>
        <tr><td>Round trip בין יבשות</td><td>~150 ms</td></tr>
      </tbody>
    </table></div>
    <p>יום = 86,400 שניות ≈ \(10^5\). לכן 1M בקשות ביום ≈ 12 QPS בממוצע. שיא הוא בדרך כלל פי 2–5 מהממוצע.</p>
  </div>
  <div data-ex="qps"></div>

  <h2>Scaling</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Vertical</b> (scale up): מכונה חזקה יותר. פשוט, אבל יש תקרה, והיא נקודת כשל יחידה.</li>
      <li><b>Horizontal</b> (scale out): עוד מכונות. דורש שהשירות יהיה <b>stateless</b>: ה-session ב-Redis או ב-JWT, קבצים ב-S3, לא בזיכרון או בדיסק המקומי. אז כל בקשה יכולה להגיע לכל מופע, ו-autoscaling פשוט מוסיף pods.</li>
      <li>ה-state תמיד נשאר איפשהו: ב-DB, ב-cache, ב-Kafka. שם הסקייל באמת קשה.</li>
    </ul>
  </div>

  <h2>Load Balancing</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>L4</b> (TCP): מהיר, לא רואה תוכן. <b>L7</b> (HTTP): ניתוב לפי path/header, TLS termination, retries. (NGINX, Envoy, ALB.)</li>
      <li>אלגוריתמים: round robin, <b>least connections</b> (טוב כשבקשות שונות באורכן, כמו אינפרנס), weighted, <b>consistent hashing</b> (כשרוצים שאותו משתמש/מפתח יגיע לאותו שרת, למשל בשביל cache מקומי).</li>
      <li><b>Health checks</b>: liveness (התהליך חי?) מול readiness (מוכן לקבל תנועה? למשל המודל כבר נטען). מודל שנטען 40 שניות בלי readiness probe = שגיאות בכל פריסה.</li>
    </ul>
  </div>

  <h2>Caching</h2>
  <div class="concept">
    <div class="table-wrap"><table>
      <thead><tr><th>אסטרטגיה</th><th>איך</th><th>מתי</th></tr></thead>
      <tbody>
        <tr><td><b>Cache-aside</b> (lazy)</td><td>האפליקציה קוראת מה-cache; miss ⇒ קוראת מה-DB וכותבת ל-cache</td><td>ברירת המחדל. רק מה שנדרש נכנס</td></tr>
        <tr><td><b>Write-through</b></td><td>כל כתיבה הולכת ל-cache ול-DB יחד</td><td>cache תמיד עדכני, כתיבות איטיות יותר</td></tr>
        <tr><td><b>Write-back</b></td><td>כותבים ל-cache, וה-DB מתעדכן אחר כך</td><td>כתיבות מהירות, סיכון לאובדן נתונים</td></tr>
      </tbody>
    </table></div>
    <ul class="tight">
      <li><b>Invalidation</b>: "שני הדברים הקשים במדעי המחשב". TTL כרשת ביטחון, ומחיקה מפורשת בעדכון (delete, לא update, כדי לא לכתוב ערך ישן ב-race).</li>
      <li><b>Eviction</b>: LRU, LFU.</li>
      <li><b>Cache stampede</b> (thundering herd): מפתח פופולרי פג, ואלפי בקשות הולכות ל-DB בבת אחת. פתרונות: lock / request coalescing (רק בקשה אחת מחשבת), TTL עם jitter, רענון מוקדם ברקע.</li>
      <li><b>ב-ML</b>: cache של embeddings, של תחזיות לקלט זהה, ושל features. ל-LLM: prompt caching ו-semantic cache.</li>
    </ul>
  </div>
  <div data-ex="cache"></div>

  <h2>מסדי נתונים בסקייל</h2>
  <div class="concept">
    <h3>Replication</h3>
    <p><b>Leader-follower</b>: כל הכתיבות ל-leader, הקריאות מתחלקות בין read replicas. <b>Replication lag</b>: משתמש כותב ומיד קורא מ-replica שעוד לא התעדכן ⇒ "התגובה שלי נעלמה". פתרון: <b>read-your-writes</b>: קריאה מה-leader זמן קצר אחרי כתיבה, או לפי גרסה. Sync replication = עקביות אבל latency; async = מהיר אבל סיכון לאובדן ב-failover.</p>
    <h3>Sharding (partitioning)</h3>
    <p>מפצלים את הנתונים בין כמה DB לפי <b>shard key</b>.</p>
    <ul class="tight">
      <li><b>Hash</b>: פיזור אחיד; שאילתות טווח קשות.</li>
      <li><b>Range</b>: טווחים (לפי תאריך, לפי א-ב); שאילתות טווח קלות, סיכון ל-hot shard (כל הכתיבות של היום לאותו shard).</li>
      <li><b>Consistent hashing</b>: כשמוסיפים שרת, זזים רק כ-\(1/N\) מהמפתחות, לא כמעט כולם. (ראה סימולציה.)</li>
      <li><b>Hot keys</b>: סלבריטי עם 100M עוקבים. פתרונות: cache, פיצול המפתח (key#1..key#10), טיפול מיוחד.</li>
      <li>החיסרון הגדול: joins וטרנזקציות בין shards נעשים קשים מאוד. לכן בוחרים shard key שרוב השאילתות נשארות בתוכו (למשל tenant_id).</li>
    </ul>
  </div>
  <div data-widget="hashring"></div>

  <div class="concept">
    <h3>SQL מול NoSQL</h3>
    <ul class="tight">
      <li><b>Relational</b> (Postgres, MySQL): schema, joins, טרנזקציות ACID. ברירת מחדל טובה. גדל רחוק יותר ממה שחושבים, עם replicas ו-partitioning.</li>
      <li><b>Key-value</b> (Redis, DynamoDB): גישה לפי מפתח, latency נמוך, סקייל אופקי. online feature store.</li>
      <li><b>Wide-column</b> (Cassandra, Bigtable): כתיבות מאסיביות, time series, events.</li>
      <li><b>Document</b> (MongoDB): JSON גמיש.</li>
      <li><b>Analytics / columnar</b> (BigQuery, Snowflake, ClickHouse, Parquet): סריקות ואגרגציות על מיליארדי שורות. offline features ואימון.</li>
      <li><b>Vector</b> (pgvector, Milvus, Qdrant): חיפוש דמיון על embeddings.</li>
    </ul>
  </div>

  <h2>CAP ו-Consistency</h2>
  <div class="concept">
    <p><b>CAP</b>: כשיש <b>P</b>artition ברשת (וזה יקרה), צריך לבחור בין <b>C</b>onsistency (לסרב לענות כדי לא להחזיר מידע ישן) ל-<b>A</b>vailability (לענות, אולי עם מידע ישן). <b>PACELC</b> משלים: <b>E</b>lse, בזמן רגיל, הבחירה היא בין <b>L</b>atency ל-<b>C</b>onsistency.</p>
    <ul class="tight">
      <li><b>Strong / linearizable</b>: כל קריאה רואה את הכתיבה האחרונה. בנקאות, מלאי, נעילות.</li>
      <li><b>Eventual</b>: בסוף כולם יתכנסו. לייקים, צפיות, פיד.</li>
      <li><b>Quorum</b>: עם \(N\) רפליקות, אם \(R + W > N\) כל קריאה חופפת לכתיבה האחרונה.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> אל תגיד "אני בוחר AP". תגיד לאיזה חלק במערכת: "יתרת חשבון: CP. מונה צפיות: AP עם eventual consistency."</div>
  </div>

  <h2>עבודה אסינכרונית</h2>
  <div class="concept">
    <p>לא כל דבר צריך לקרות בתוך ה-request. שליחת מייל, עיבוד וידאו, אימון מודל, scoring של batch: מכניסים לתור ומחזירים מיד <code>202 Accepted</code>.</p>
    <ul class="tight">
      <li><b>Queue</b> (RabbitMQ, SQS): כל הודעה נצרכת על ידי worker אחד ונמחקת. חלוקת עבודה.</li>
      <li><b>Log / pub-sub</b> (Kafka): ההודעות נשמרות, הרבה צרכנים עצמאיים קוראים כל אחד בקצב שלו, אפשר "לחזור אחורה". (פרק 10.)</li>
      <li><b>Workflow engine</b> (Temporal): כשיש תהליך רב-שלבי עם מצב, retries, המתנות ופיצוי. (פרק 11.)</li>
      <li><b>Backpressure</b>: מה קורה כשהצרכנים לא עומדים בקצב? התור גדל, ה-latency עולה. צריך לנטר lag ולהגביל/להאט את המפיקים או להוסיף צרכנים.</li>
    </ul>
  </div>

  <h2>Resilience: כשדברים נכשלים</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Timeouts</b> על כל קריאה רשתית. בלי timeout, שירות איטי אחד "תופס" את כל ה-threads שלך.</li>
      <li><b>Retries עם exponential backoff + jitter</b>: 100ms, 200ms, 400ms… עם רנדומיות, כדי שאלף לקוחות לא ינסו שוב באותה מילי-שנייה. רק על שגיאות זמניות (5xx, timeout), לא על 400.</li>
      <li><b>Idempotency</b>: retry בטוח רק אם הפעולה אידמפוטנטית. לקוח שולח <code>Idempotency-Key</code>; השרת שומר את התוצאה לפי המפתח ומחזיר אותה בבקשה חוזרת, במקום לחייב פעמיים. <code>PUT</code> ו-<code>DELETE</code> אידמפוטנטיים מטבעם, <code>POST</code> לא.</li>
      <li><b>Circuit breaker</b>: אחרי X כשלונות, מפסיקים לקרוא לשירות לזמן מה ומחזירים fallback מיד. מונע cascade failure.</li>
      <li><b>Bulkhead</b>: pools נפרדים לתלויות שונות, כדי שתלות איטית אחת לא תשאב את כל המשאבים.</li>
      <li><b>Rate limiting</b>: <b>token bucket</b> (דליים מתמלאים בקצב קבוע, כל בקשה לוקחת token, מאפשר bursts), sliding window. בשרת API, ב-gateway, ולכל לקוח. מחזירים <code>429</code>.</li>
      <li><b>Graceful degradation</b>: אם שירות ההמלצות למטה, מציגים "פופולרי". המוצר ממשיך לעבוד.</li>
    </ul>
    <div class="note trap"><b>Retry storm:</b> שירות A עושה 3 retries ל-B, שעושה 3 ל-C ⇒ C מקבל פי 9 תנועה בדיוק כשהוא חלש. מגבילים retries לשכבה אחת או משתמשים ב-retry budget.</div>
  </div>

  <h2>טרנזקציות מבוזרות</h2>
  <div class="concept">
    <p>כשהזמנה דורשת לחייב כרטיס (שירות תשלומים), לשריין מלאי (שירות מלאי) ולתזמן משלוח, אין טרנזקציית DB אחת שעוטפת הכול.</p>
    <ul class="tight">
      <li><b>2PC</b> (two-phase commit): coordinator שואל את כולם "מוכנים?" ואז "commit". עקבי, אבל חוסם ושביר. כמעט לא משתמשים בו בין מיקרו-שירותים.</li>
      <li><b>Saga</b>: רצף טרנזקציות מקומיות, ולכל צעד <b>פעולה מפצה</b> (compensation): אם המשלוח נכשל ⇒ שחרר מלאי ⇒ החזר כסף. Choreography (כל שירות מגיב לאירועים) או orchestration (מתזמר מרכזי, למשל Temporal).</li>
      <li><b>Transactional outbox</b>: הבעיה: לכתוב ל-DB ולשלוח לקפקא "אטומית". הפתרון: כותבים את האירוע לטבלת outbox <b>באותה טרנזקציה</b>, ותהליך נפרד (או CDC כמו Debezium) מפרסם אותה לקפקא.</li>
    </ul>
  </div>

  <h2>Observability</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Metrics</b> (Prometheus + Grafana): מספרים לאורך זמן. RED לשירותים: Rate, Errors, Duration. USE למשאבים: Utilization, Saturation, Errors.</li>
      <li><b>Logs</b>: מובנים (JSON) עם request_id.</li>
      <li><b>Traces</b> (OpenTelemetry, Jaeger): מסלול בקשה אחת דרך כל השירותים. מראה איפה הזמן הלך.</li>
      <li><b>SLI</b> (מה מודדים: % בקשות מתחת ל-200ms), <b>SLO</b> (היעד: 99.9%), <b>SLA</b> (חוזה עם הלקוח, עם קנס). <b>Error budget</b> = 0.1% שמותר "לבזבז" על פריסות וניסויים.</li>
    </ul>
  </div>
  <div data-ex="sla"></div>

  <h2>מסגרת לראיון System Design</h2>
  <div class="concept">
    <ol class="tight">
      <li><b>דרישות</b> (5 דק'): פונקציונליות; ולא-פונקציונליות: סקייל, latency, זמינות, עקביות. לשאול, לא להניח.</li>
      <li><b>הערכות</b>: QPS, אחסון, רוחב פס.</li>
      <li><b>API ומודל נתונים</b>.</li>
      <li><b>High-level design</b>: קופסאות וחצים, זרימה מקצה לקצה.</li>
      <li><b>Deep dive</b>: הצוואר בקבוק העיקרי. sharding, caching, תורים.</li>
      <li><b>כשלים וטרייד-אופים</b>: מה קורה כשכל רכיב נופל? מה היית עושה אחרת עם פי 10 תנועה?</li>
    </ol>
    <div class="note interview"><b>בראיון:</b> לחשוב בקול, לנמק כל בחירה בטרייד-אוף ("בחרתי Cassandra כי הכתיבות פי 100 מהקריאות ואני מוכן לוותר על joins"), ולא לקפוץ לטכנולוגיה לפני שהבנת את הדרישות.</div>
  </div>
  `,
  exercises: {
    qps: {
      title: "חישוב QPS",
      task: String.raw`<p>לשירות 5 מיליון משתמשים פעילים ביום, וכל אחד מבצע בממוצע 40 קריאות API ביום. מה ה-QPS <b>הממוצע</b>? (הנח 86,400 שניות ביום)</p>`,
      answer: 5e6 * 40 / 86400, tol: 0.02, placeholder: "QPS",
      solution: String.raw`<p>\(5\times10^6 \times 40 / 86{,}400 \approx 2{,}315\) QPS. עם שיא פי 3: כ-7,000 QPS. אם כל קריאה מפעילה מודל של 20ms על CPU, צריך כ-\(7000\times0.02 = 140\) ליבות בשיא, לפני מרווח ביטחון.</p>`,
    },
    cache: {
      title: "Latency ממוצע עם cache",
      task: String.raw`<p>Hit rate של 90%. קריאה ל-cache: 1ms. ב-miss: קוראים ל-cache (1ms), ואז ל-DB (20ms). מה ה-latency הממוצע ב-ms?</p>`,
      answer: 3, tol: 0.01, placeholder: "ms",
      solution: String.raw`<p>\(0.9\times1 + 0.1\times(1+20) = 0.9 + 2.1 = 3\)ms. אם ה-hit rate יורד ל-80%: 5ms, כמעט פי 2. וה-DB מקבל פי 2 עומס. לכן ירידה ב-hit rate היא התרעה חשובה.</p>`,
    },
    sla: {
      title: "Error budget",
      task: String.raw`<p>SLO של 99.9% זמינות. כמה <b>דקות</b> השבתה מותרות בחודש של 30 יום?</p>`,
      answer: 43.2, tol: 0.01, placeholder: "דקות",
      solution: String.raw`<p>\(30\times24\times60\times0.001 = 43.2\) דקות. ב-99.99% זה כבר 4.3 דקות, כלומר כל פריסה חייבת להיות בלי downtime. ושים לב: שני שירותים בשרשרת, כל אחד 99.9%, נותנים יחד רק כ-99.8%.</p>`,
    },
  },
  quiz: [
    { q: "למה שירות צריך להיות stateless כדי לגדול אופקית?",
      o: ["כדי שכל מופע יוכל לטפל בכל בקשה, ואפשר להוסיף מופעים", "כי שירות stateless תמיד מהיר יותר משירות עם state", "כי אחרת אי אפשר לשים אותו מאחורי load balancer", "כדי לחסוך זיכרון כשיש הרבה מופעים"], a: 0,
      why: "אם ה-session בזיכרון של מופע מסוים, המשתמש קשור אליו. כשהוא נופל או כשמוסיפים מופעים, ה-state הולך לאיבוד או לא מאוזן." },
    { q: "מפתח פופולרי ב-cache פג, ו-10,000 בקשות פוגעות ב-DB בבת אחת. איך קוראים לזה ומה עושים?",
      o: ["Cache stampede; request coalescing ו-TTL עם jitter", "Replication lag; קוראים מה-leader בזמן העומס", "Hot shard; מוסיפים עוד shard ומחלקים מחדש", "Split brain; מוסיפים quorum ל-cluster של ה-cache"], a: 0,
      why: "Thundering herd על cache. נותנים לבקשה אחת לחשב ולשאר לחכות לתוצאה, ומפזרים את זמני התפוגה." },
    { q: "משתמש עדכן פרופיל, רענן את הדף, ורואה את הערך הישן. מה הסיבה הסבירה?",
      o: ["ה-load balancer שלח את העדכון למופע עם קוד ישן", "Replication lag: הקריאה הגיעה ל-replica שעוד לא התעדכן", "ה-DB ביטל את הכתיבה בגלל rollback שקט", "בעיית CORS שחסמה את בקשת העדכון"], a: 1,
      why: "Async replication. פתרון: read-your-writes: לקרוא מה-leader זמן קצר אחרי כתיבה של אותו משתמש." },
    { q: "למה מוסיפים jitter ל-exponential backoff?",
      o: ["כדי שה-retries יגיעו מהר יותר לשרת", "כדי שלקוחות שנכשלו יחד לא ינסו שוב באותו רגע", "כדי לעקוף את ה-rate limiting של השרת", "כדי לשמור על סדר ההודעות בין retries"], a: 1,
      why: "בלי jitter, כל הלקוחות שנכשלו בשנייה X ינסו שוב יחד בשנייה X+1, X+3… ויפילו את השירות שוב בגלים." },
    { q: "צריך לשמור הזמנה ב-DB ולפרסם אירוע לקפקא, בלי מצב שבו קורה רק אחד מהם. מה הדפוס?",
      o: ["לכתוב ל-DB ואז לקפקא, עם rollback ב-catch", "2PC בין Postgres לקפקא עם coordinator", "Transactional outbox: האירוע נכתב לטבלה באותה טרנזקציה", "לכתוב לשניהם במקביל ולבדוק ששניהם הצליחו"], a: 2,
      why: "כל סדר של שתי כתיבות נפרדות יכול להיכשל באמצע. ה-outbox הופך את זה לטרנזקציה מקומית אחת, והפרסום הוא at-least-once." },
    { q: "לפי CAP, מה מערכת צריכה לבחור בזמן network partition?",
      o: ["בין consistency ל-availability", "בין latency ל-throughput", "בין SQL ל-NoSQL", "בין partition tolerance לזמינות"], a: 0,
      why: "Partitions הם עובדה, לא בחירה. השאלה היא אם לענות עם מידע שאולי ישן (A) או לסרב (C)." },
    { q: "למה מחיקה מה-cache עדיפה על עדכון ה-cache בזמן כתיבה ל-DB?",
      o: ["כי מחיקה ב-Redis מהירה יותר מעדכון", "אין הבדל, שתי הגישות שקולות", "כדי לפנות מה-cache ערכים שלא נקראים", "כי עדכונים מקבילים עלולים להשאיר ב-cache ערך ישן"], a: 3,
      why: "בעדכון יש race: A כותב 1, B כותב 2, B מעדכן cache ל-2, A מעדכן cache ל-1. ה-DB אומר 2 וה-cache 1, עד ה-TTL." },
  ],
  open: [
    { q: "תכנן שירות שמחזיר תחזית של מודל ML ל-10,000 בקשות בשנייה עם p99 של 50ms.",
      a: String.raw`<ol class="tight"><li><b>הבהרות</b>: גודל המודל, CPU או GPU, features: מגיעים בבקשה או צריך לשלוף, עד כמה התוצאה תלויה בהקשר (אפשר cache?).</li>
      <li><b>ארכיטקטורה</b>: LB (least-connections) ← שירות inference stateless ב-Kubernetes עם HPA לפי CPU/QPS ← feature store online (Redis) ← שרת מודל עם dynamic batching אם GPU.</li>
      <li><b>Latency</b>: תקציב לכל שלב; שליפת features במקביל (batch get); מודל נטען בעלייה; readiness probe; quantization/ONNX; cache לתחזיות של קלטים חוזרים.</li>
      <li><b>קיבולת</b>: אם מופע עושה 500 RPS ב-p99 התקין, צריך כ-20 מופעים + 30–50% מרווח, בכמה AZ.</li>
      <li><b>Resilience</b>: timeout לשליפת features עם ברירת מחדל, fallback (מודל פשוט/חוק) אם המודל לא עונה, circuit breaker, rate limiting.</li>
      <li><b>תפעול</b>: canary לגרסאות מודל, מדדי RED + drift, logging של features ותחזיות (async, דרך Kafka) לאימון הבא.</li></ol>` },
    { q: "מה זה idempotency, ואיך מממשים אותו ב-API של תשלומים?",
      a: String.raw`<p>פעולה אידמפוטנטית: ביצוע שלה פעמיים שקול לביצוע פעם אחת. חיוני כי ברשת אין "exactly once": לקוח שקיבל timeout לא יודע אם הבקשה עברה, ושולח שוב.</p>
      <p><b>מימוש:</b> הלקוח מייצר <code>Idempotency-Key</code> (UUID) לכל פעולה לוגית ושולח בכל retry. השרת, בטרנזקציה: אם המפתח קיים, מחזיר את התגובה השמורה; אם לא, מבצע, שומר תוצאה + מפתח (unique constraint) ומחזיר. לטפל בבקשה מקבילה עם אותו מפתח (lock או סטטוס "בתהליך"), ולתת למפתחות TTL.</p>
      <p>אותו עיקרון בצרכני Kafka ובאקטיביטיז של Temporal: dedup לפי מזהה ייחודי של ההודעה/הפעולה.</p>` },
    { q: "ה-DB הוא צוואר הבקבוק. מה הצעדים, לפי הסדר?",
      a: String.raw`<ol class="tight"><li><b>למדוד</b>: אילו שאילתות (pg_stat_statements), קריאות או כתיבות, CPU, IO או locks.</li>
      <li><b>שאילתות ואינדקסים</b>: EXPLAIN, אינדקסים חסרים, N+1 queries, pagination נכון. הכי זול והכי משפיע.</li>
      <li><b>Connection pooling</b> (PgBouncer).</li>
      <li><b>Caching</b> לקריאות חמות.</li>
      <li><b>Read replicas</b> אם עומס הקריאות שולט.</li>
      <li><b>Vertical scaling</b>: לפעמים הדרך הכי זולה.</li>
      <li><b>הפרדת workloads</b>: אנליטיקה ל-warehouse; כתיבות מאסיביות דרך תור.</li>
      <li><b>Sharding</b>: רק כשאין ברירה, עם shard key שנבחר בקפידה.</li></ol>` },
  ],
});

/* ---------- widget: modulo vs consistent hashing ---------- */
G.widget("hashring", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Consistent hashing מול modulo</h3>
    <div class="sub">2,000 מפתחות מפוזרים על שרתים. לחץ "הוסף שרת" וראה כמה מפתחות נאלצים לעבור שרת, בכל אחת מהשיטות. בשיטת modulo \(\text{hash}(k) \bmod N\), כמעט הכול זז.</div>
    <svg viewBox="0 0 400 200" role="img" aria-label="טבעת hash"></svg>
    <div class="ctrl">
      <label>שרתים <span class="val" data-s="n"></span></label>
      <label>Virtual nodes לשרת <input type="range" min="1" max="100" step="1" value="50"><output></output></label>
      <span class="btn-row start" style="flex:1 1 auto">
        <button type="button" class="btn primary small" data-a="add">+ הוסף שרת</button>
        <button type="button" class="btn ghost small" data-a="rm">− הסר שרת</button>
      </span>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="mod"></b><small>זזו ב-modulo</small></div>
      <div class="stat"><b data-s="ch"></b><small>זזו ב-consistent hashing</small></div>
      <div class="stat"><b data-s="ideal"></b><small>המינימום התיאורטי \(1/N\)</small></div>
      <div class="stat"><b data-s="bal"></b><small>עומס על השרת הכי עמוס (מול ממוצע)</small></div>
    </div>`;
  const svg = el.querySelector("svg");
  const vIn = el.querySelector("input");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const COLS = ["var(--accent)", "var(--warm)", "var(--ok)", "var(--bad)", "var(--cool)", "var(--ink-soft)", "#9b59b6", "#16a085", "#d35400", "#7f8c8d"];
  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; };
  const keys = Array.from({ length: 2000 }, (_, i) => h32("key-" + i));
  let N = 4, prev = null;
  function ring(n, v) {
    const pts = [];
    for (let s = 0; s < n; s++) for (let j = 0; j < v; j++) pts.push([h32(`srv-${s}-vn-${j}`), s]);
    return pts.sort((a, b) => a[0] - b[0]);
  }
  function lookup(r, k) {
    let lo = 0, hi = r.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (r[m][0] < k) lo = m + 1; else hi = m; }
    return r[lo % r.length][1];
  }
  function compute(n) {
    const v = +vIn.value;
    const r = ring(n, v);
    return { r, ch: keys.map(k => lookup(r, k)), mod: keys.map(k => k % n) };
  }
  function draw(changedFrom) {
    vIn.nextElementSibling.textContent = vIn.value;
    q("n").textContent = N;
    const cur = compute(N);
    if (changedFrom) {
      const moved = (a, b) => a.filter((x, i) => x !== b[i]).length / a.length;
      q("mod").textContent = (moved(cur.mod, changedFrom.mod) * 100).toFixed(0) + "%";
      q("ch").textContent = (moved(cur.ch, changedFrom.ch) * 100).toFixed(0) + "%";
    } else { q("mod").textContent = "–"; q("ch").textContent = "–"; }
    q("ideal").textContent = (100 / Math.max(N, changedFrom ? changedFrom.n : N)).toFixed(0) + "%";
    const load = new Array(N).fill(0); cur.ch.forEach(s => load[s]++);
    q("bal").textContent = "×" + (Math.max(...load) / (keys.length / N)).toFixed(2);
    // Ring drawing: arcs coloured by owning server.
    const cx = 100, cy = 100, R = 80;
    const ang = (h) => h / 4294967296 * 2 * Math.PI - Math.PI / 2;
    let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--line)" stroke-width="10"/>`;
    const r = cur.r;
    for (let i = 0; i < r.length; i++) {
      const a0 = ang(i === 0 ? r[r.length - 1][0] - 4294967296 : r[i - 1][0]), a1 = ang(r[i][0]);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      g += `<path d="M${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 ${large} 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)}" fill="none" stroke="${COLS[r[i][1] % COLS.length]}" stroke-width="10"/>`;
    }
    // Load bars per server.
    const bw = Math.min(30, 185 / N - 4);
    load.forEach((l, s) => {
      const hh = l / keys.length * 150 * Math.min(N, 6) / 2;
      g += `<rect x="${215 + s * (bw + 4)}" y="${180 - hh}" width="${bw}" height="${hh}" rx="3" fill="${COLS[s % COLS.length]}"/>`;
    });
    g += `<text x="300" y="196" class="d-small" text-anchor="middle">מפתחות לשרת</text>`;
    svg.innerHTML = g;
  }
  el.querySelector('[data-a="add"]').addEventListener("click", () => { if (N >= 10) return; const before = Object.assign(compute(N), { n: N }); N++; draw(before); });
  el.querySelector('[data-a="rm"]').addEventListener("click", () => { if (N <= 2) return; const before = Object.assign(compute(N), { n: N }); N--; draw(before); });
  vIn.addEventListener("input", () => draw(null));
  draw(null);
});
