/* Chapter 10: Kafka */
G.chapter({
  id: "kafka",
  group: "sys",
  title: "Apache Kafka",
  sub: "Topics, partitions, offsets, consumer groups, replication, delivery semantics, ordering ו-compaction",
  main: true,
  intro: String.raw`Kafka הוא "מערכת העצבים" של רוב מערכות הנתונים הגדולות: כל אירוע עובר דרכו, ומשם לשירותים, ל-feature store, ל-warehouse ולמודלים. בראיון מצפים שתבין לא רק "זה תור", אלא איך הוא שומר על סדר, על עמידות ועל סקייל, ואיפה הוא לא מבטיח את מה שחושבים.`,
  html: String.raw`
  <h2>מה זה Kafka, בעצם</h2>
  <div class="concept">
    <p>Kafka הוא <b>commit log מבוזר</b>: רצף הודעות שרק מוסיפים לסופו (append-only), נשמר בדיסק, משוכפל בין שרתים, וכל צרכן קורא ממנו לפי <b>מיקום</b> משלו. ההודעות <b>לא נמחקות</b> כשקוראים אותן; הן נמחקות לפי מדיניות retention (למשל 7 ימים).</p>
    <p>מכאן היכולות: הרבה צרכנים עצמאיים על אותם נתונים (fan-out), צרכן שנפל ממשיך מאיפה שעצר, ואפשר "לחזור אחורה" ולעבד מחדש (replay), למשל כדי לחשב features חדשים על ההיסטוריה.</p>
    <div class="note analogy"><b>מ-Full Stack:</b> תחשוב על טבלה append-only ב-DB שכל שירות מחזיק אצלו "עד איזה id קראתי". Kafka הוא זה, מבוזר, בקצב של מיליוני הודעות בשנייה.</div>
  </div>

  <h2>המבנה</h2>
  <figure class="diagram">
    <svg viewBox="0 0 720 230" role="img" aria-label="topic עם partitions וקבוצות צרכנים" direction="ltr">
      <defs><marker id="ar10" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--ink-soft)"/></marker></defs>
      <rect x="10" y="40" width="100" height="40" rx="8" class="d-box"/><text x="60" y="65" class="d-label" text-anchor="middle">Producer</text>
      <rect x="10" y="130" width="100" height="40" rx="8" class="d-box"/><text x="60" y="155" class="d-label" text-anchor="middle">Producer</text>
      <rect x="150" y="10" width="330" height="210" rx="12" class="d-acc" fill-opacity=".35"/><text x="315" y="30" class="d-label" text-anchor="middle">Topic: payments</text>
      <g class="d-small">
        <rect x="170" y="45" width="290" height="44" rx="6" class="d-box"/><text x="180" y="72">P0</text>
        <rect x="170" y="105" width="290" height="44" rx="6" class="d-box"/><text x="180" y="132">P1</text>
        <rect x="170" y="165" width="290" height="44" rx="6" class="d-box"/><text x="180" y="192">P2</text>
      </g>
      <g fill="var(--accent)" fill-opacity=".25" stroke="var(--accent)">
        <rect x="205" y="54" width="26" height="26" rx="4"/><rect x="235" y="54" width="26" height="26" rx="4"/><rect x="265" y="54" width="26" height="26" rx="4"/><rect x="295" y="54" width="26" height="26" rx="4"/><rect x="325" y="54" width="26" height="26" rx="4"/>
        <rect x="205" y="114" width="26" height="26" rx="4"/><rect x="235" y="114" width="26" height="26" rx="4"/><rect x="265" y="114" width="26" height="26" rx="4"/>
        <rect x="205" y="174" width="26" height="26" rx="4"/><rect x="235" y="174" width="26" height="26" rx="4"/><rect x="265" y="174" width="26" height="26" rx="4"/><rect x="295" y="174" width="26" height="26" rx="4"/>
      </g>
      <g class="d-small" text-anchor="middle"><text x="218" y="71">0</text><text x="248" y="71">1</text><text x="278" y="71">2</text><text x="308" y="71">3</text><text x="338" y="71">4</text><text x="218" y="131">0</text><text x="248" y="131">1</text><text x="278" y="131">2</text><text x="218" y="191">0</text><text x="248" y="191">1</text><text x="278" y="191">2</text><text x="308" y="191">3</text></g>
      <text x="400" y="71" class="d-small">offset →</text>
      <path d="M110 60L168 66" class="d-line" marker-end="url(#ar10)"/><path d="M110 150L168 128" class="d-line" marker-end="url(#ar10)"/><path d="M110 150L168 186" class="d-line" marker-end="url(#ar10)"/>
      <rect x="520" y="20" width="190" height="90" rx="10" class="d-ok"/><text x="615" y="40" class="d-label" text-anchor="middle">Group: fraud-model</text>
      <rect x="532" y="52" width="80" height="44" rx="6" class="d-box"/><text x="572" y="72" class="d-small" text-anchor="middle">C1</text><text x="572" y="88" class="d-small" text-anchor="middle">P0, P1</text>
      <rect x="620" y="52" width="80" height="44" rx="6" class="d-box"/><text x="660" y="72" class="d-small" text-anchor="middle">C2</text><text x="660" y="88" class="d-small" text-anchor="middle">P2</text>
      <rect x="520" y="130" width="190" height="80" rx="10" class="d-warm"/><text x="615" y="150" class="d-label" text-anchor="middle">Group: warehouse</text>
      <rect x="575" y="160" width="80" height="40" rx="6" class="d-box"/><text x="615" y="178" class="d-small" text-anchor="middle">C1</text><text x="615" y="193" class="d-small" text-anchor="middle">P0, P1, P2</text>
      <path d="M460 67H518" class="d-line" marker-end="url(#ar10)"/><path d="M460 187H518" class="d-line" marker-end="url(#ar10)"/>
    </svg>
    <figcaption>topic מחולק ל-partitions. כל partition הוא log עם offsets עולים. כל קבוצת צרכנים קוראת את <b>כל</b> ההודעות, בנפרד מקבוצות אחרות. בתוך קבוצה, כל partition שייך לצרכן אחד בלבד.</figcaption>
  </figure>

  <dl class="gloss">
    <dt>Broker</dt><dd>שרת Kafka. cluster = כמה brokers.</dd>
    <dt>Topic</dt><dd>קטגוריה לוגית של הודעות (payments, clicks).</dd>
    <dt>Partition</dt><dd>יחידת המקביליות, הסדר והשכפול. topic מחולק ל-\(N\) partitions שמפוזרים בין brokers.</dd>
    <dt>Offset</dt><dd>מספר רץ של הודעה <b>בתוך partition</b>. לא ייחודי ב-topic.</dd>
    <dt>Record</dt><dd>key, value, headers, timestamp. ה-key קובע partition.</dd>
    <dt>Consumer group</dt><dd>קבוצת צרכנים שמתחלקת בעבודה. כל קבוצה מחזיקה offsets משלה.</dd>
    <dt>Retention</dt><dd>כמה זמן או גודל שומרים (למשל 7 ימים), או compaction.</dd>
    <dt>KRaft</dt><dd>מנגנון ה-metadata וה-consensus הפנימי (Raft) שהחליף את ZooKeeper. מ-Kafka 4.0 ZooKeeper לא נתמך יותר.</dd>
  </dl>

  <h2>Producer</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Partitioning</b>: יש key ⇒ \(\text{hash}(\text{key}) \bmod N\) (murmur2). אותו key תמיד לאותו partition, וזה מה שנותן סדר לכל key. אין key ⇒ sticky partitioner (ממלא batch ל-partition אחד, ואז עובר).</li>
      <li><b>Batching</b>: <code>linger.ms</code> (כמה לחכות כדי למלא batch) ו-<code>batch.size</code>. עם <b>compression</b> (lz4/zstd). הסוד של ה-throughput.</li>
      <li><b>acks</b>: <code>0</code> לא מחכה (מהיר, עלול לאבד); <code>1</code> רק ה-leader כתב (אובדן אם הוא נופל לפני שכפול); <code>all</code> כל ה-ISR כתבו (עמיד). ברירת המחדל ב-Kafka 3+ היא <code>all</code>.</li>
      <li><b>Idempotent producer</b> (<code>enable.idempotence=true</code>, ברירת מחדל מ-3.0): לכל producer מזהה (PID) ולכל הודעה מספר רצף לכל partition. ה-broker זורק כפילויות שנוצרו מ-retry, ושומר על סדר גם עם כמה בקשות במקביל (עד 5 in-flight).</li>
    </ul>
  </div>

  <h2>Replication ועמידות</h2>
  <div class="concept">
    <p>לכל partition יש <b>leader</b> ו-followers (לפי <code>replication.factor</code>, בדרך כלל 3). כתיבות וקריאות עוברות דרך ה-leader; ה-followers מעתיקים ממנו.</p>
    <ul class="tight">
      <li><b>ISR</b> (in-sync replicas): הרפליקות שמעודכנות מספיק. follower שמפגר יוצא מה-ISR.</li>
      <li><b><code>min.insync.replicas</code></b>: עם <code>acks=all</code>, כתיבה מצליחה רק אם לפחות כך וכך רפליקות ב-ISR אישרו. השילוב הקלאסי: <b>RF=3, min.insync=2, acks=all</b> ⇒ שורד נפילה של broker אחד בלי אובדן ובלי להפסיק לקבל כתיבות.</li>
      <li><b>Unclean leader election</b>: האם מותר לבחור leader מחוץ ל-ISR? כן = זמינות על חשבון אובדן הודעות. ברירת המחדל: לא.</li>
      <li>הצרכנים רואים רק הודעות עד ה-<b>high watermark</b>: מה שכבר שוכפל לכל ה-ISR.</li>
    </ul>
  </div>
  <div data-ex="isr"></div>

  <h2>Consumers ו-Consumer Groups</h2>
  <div class="concept">
    <ul class="tight">
      <li>בתוך קבוצה, <b>כל partition מוקצה לצרכן אחד בלבד</b>. לכן מספר ה-partitions הוא <b>תקרת המקביליות</b> של קבוצה: 6 partitions ו-10 צרכנים ⇒ 4 צרכנים מובטלים.</li>
      <li>צרכן אחד יכול לקרוא מכמה partitions.</li>
      <li><b>Rebalance</b>: כשצרכן מצטרף, עוזב או לא שולח heartbeat בזמן (או ש-<code>max.poll.interval.ms</code> עבר כי העיבוד איטי), ה-partitions מחולקים מחדש. בפרוטוקול הישן (eager) כל הקבוצה עוצרת. <b>Cooperative incremental</b> מעביר רק את מה שצריך, ו-<b>static membership</b> (<code>group.instance.id</code>) מונע rebalance בהפעלה מחדש קצרה. Kafka 4 מביא פרוטוקול חדש (KIP-848) שמנוהל בצד ה-broker.</li>
      <li><b>Offsets</b> נשמרים ב-topic פנימי <code>__consumer_offsets</code>. ה-commit אומר "עיבדתי עד כאן".</li>
      <li><b>Consumer lag</b> = offset אחרון ב-partition פחות ה-offset שהקבוצה עשתה לו commit. <b>המדד הכי חשוב לנטר</b>. lag שגדל ⇒ הצרכנים לא עומדים בקצב.</li>
    </ul>
  </div>
  <div data-widget="kgroups"></div>

  <h2>Delivery semantics</h2>
  <div class="concept">
    <div class="table-wrap"><table>
      <thead><tr><th>סמנטיקה</th><th>איך מקבלים</th><th>הסיכון</th></tr></thead>
      <tbody>
        <tr><td><b>At-most-once</b></td><td>commit לפני העיבוד</td><td>קריסה אחרי commit ולפני עיבוד ⇒ ההודעה אבדה</td></tr>
        <tr><td><b>At-least-once</b></td><td>עיבוד ואז commit (הנפוץ)</td><td>קריסה אחרי עיבוד ולפני commit ⇒ עיבוד כפול. לכן העיבוד חייב להיות <b>אידמפוטנטי</b></td></tr>
        <tr><td><b>Exactly-once</b></td><td>idempotent producer + <b>transactions</b> + צרכן עם <code>isolation.level=read_committed</code></td><td>מובטח רק <b>בתוך Kafka</b> (read-process-write בין topics, כמו ב-Kafka Streams)</td></tr>
      </tbody>
    </table></div>
    <div class="note trap"><b>מלכודת:</b> "Kafka נותן exactly-once" נכון רק כשגם הקלט וגם הפלט ב-Kafka. ברגע שהצרכן כותב ל-DB חיצוני, שולח מייל או קורא ל-API, חוזרים ל-at-least-once, וצריך dedup: upsert לפי מפתח, טבלת "הודעות שעובדו" באותה טרנזקציה, או לשמור את ה-offset ב-DB יחד עם התוצאה.</div>
  </div>

  <h2>סדר (Ordering)</h2>
  <div class="concept">
    <ul class="tight">
      <li>Kafka מבטיח סדר <b>רק בתוך partition</b>. אין סדר גלובלי ב-topic עם כמה partitions.</li>
      <li>צריך שכל האירועים של אותה ישות (הזמנה, משתמש, חשבון) יעובדו לפי הסדר? ⇒ <b>key = entity id</b>.</li>
      <li>סדר גלובלי אמיתי ⇒ partition אחד, כלומר בלי מקביליות. כמעט אף פעם לא באמת צריך.</li>
      <li>הוספת partitions <b>משנה</b> את המיפוי key → partition, ושוברת סדר למפתחות קיימים בזמן המעבר. לכן מתכננים מספר partitions עם מרווח מראש. (ואי אפשר להקטין מספר partitions.)</li>
      <li>Retry בצד הצרכן (לשלוח הודעה שנכשלה ל-retry topic) גם שובר סדר לאותו key. אם הסדר קריטי, צריך לחסום את ה-key עד שהבעיה נפתרת.</li>
    </ul>
  </div>

  <h2>Retention ו-Log Compaction</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Delete</b> (ברירת מחדל): מוחקים segments ישנים לפי זמן (<code>retention.ms</code>) או גודל.</li>
      <li><b>Compact</b>: שומרים לפחות את <b>הערך האחרון לכל key</b>. הודעה עם value=null (<b>tombstone</b>) מוחקת key. מתאים ל-changelog: "המצב הנוכחי של כל משתמש". כך Kafka Streams משחזר state, ו-<code>__consumer_offsets</code> עצמו compacted.</li>
      <li><b>Tiered storage</b>: segments ישנים עוברים ל-S3. retention ארוך בזול, שימושי ל-replay של היסטוריה לאימון.</li>
    </ul>
  </div>
  <div data-ex="storage"></div>

  <h2>למה Kafka מהיר</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>כתיבה וקריאה רציפות</b> לדיסק (append-only). דיסק רציף מהיר מאוד, גם HDD.</li>
      <li><b>Page cache</b> של מערכת ההפעלה במקום cache בתוך ה-JVM. צרכנים "חמים" קוראים מהזיכרון.</li>
      <li><b>Zero-copy</b> (<code>sendfile</code>): מהדיסק לרשת בלי להעתיק לזיכרון האפליקציה.</li>
      <li><b>Batching ודחיסה</b> מקצה לקצה: ה-broker לא פותח את ה-batch.</li>
      <li><b>Partitions</b>: סקייל אופקי טבעי בין brokers.</li>
    </ul>
  </div>
  <div data-ex="parts"></div>

  <h2>האקוסיסטם</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Schema Registry</b> (Avro / Protobuf / JSON Schema): חוזה לכל topic, עם בדיקת <b>תאימות</b> (backward / forward / full) לפני שמשנים schema. מונע מ-producer לשבור את כל הצרכנים.</li>
      <li><b>Kafka Connect</b>: connectors מוכנים מ/אל DB, S3, Elasticsearch, warehouse. <b>Debezium</b> ל-CDC: כל שינוי ב-Postgres הופך לאירוע.</li>
      <li><b>Stream processing</b>: Kafka Streams (ספרייה ב-JVM), <b>Flink</b> (הסטנדרט לחישובים מורכבים עם state וחלונות זמן), Spark Structured Streaming.</li>
      <li><b>DLQ</b> (dead letter queue): הודעה שנכשלת שוב ושוב (poison pill) עוברת ל-topic נפרד, כדי שלא תחסום את ה-partition.</li>
    </ul>
  </div>

  <div class="table-wrap"><table>
    <thead><tr><th></th><th>Kafka</th><th>RabbitMQ</th><th>SQS</th></tr></thead>
    <tbody>
      <tr><td><b>מודל</b></td><td>log מתמשך, צרכנים מושכים לפי offset</td><td>broker של הודעות, push, routing גמיש</td><td>תור מנוהל</td></tr>
      <tr><td><b>אחרי צריכה</b></td><td>ההודעה נשארת</td><td>נמחקת אחרי ack</td><td>נמחקת אחרי delete</td></tr>
      <tr><td><b>Replay</b></td><td>✅</td><td>❌ (חוץ מ-streams)</td><td>❌</td></tr>
      <tr><td><b>Throughput</b></td><td>מיליונים/שנייה</td><td>עשרות אלפים</td><td>גבוה, מנוהל</td></tr>
      <tr><td><b>מתאים ל</b></td><td>event streaming, fan-out, pipelines, CDC</td><td>task queues, routing מורכב, priority</td><td>תור עבודה פשוט ב-AWS</td></tr>
    </tbody>
  </table></div>

  <h2>Kafka ב-ML</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Event logging לאימון</b>: כל impression, click, purchase נכנס ל-Kafka ומשם ל-data lake. ה-labels של המודל הבא.</li>
      <li><b>Real-time features</b>: Flink מחשב "מספר עסקאות ב-10 הדקות האחרונות לכרטיס" ומעדכן את ה-online feature store.</li>
      <li><b>Streaming inference</b>: צרכן שמריץ מודל על כל אירוע ומפרסם תחזית ל-topic אחר. (קבוצת צרכנים = סקייל אופקי טבעי.)</li>
      <li><b>Prediction logging</b>: כל תחזית + ה-features שלה + גרסת המודל, ל-topic. בסיס לניטור drift, ל-join עם labels שמגיעים מאוחר, ולאימון בלי skew.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> "ה-lag של צרכן ה-inference גדל. מה תעשה?" לבדוק אם זה עומס (קצב המפיקים עלה) או האטה (המודל או תלות חיצונית איטיים); להוסיף צרכנים עד מספר ה-partitions; batch inference בתוך הצרכן; לבדוק hot partition (key לא מאוזן); ואם צריך עוד מקביליות, להגדיל partitions, בזהירות עם הסדר.</div>
  </div>
  `,
  exercises: {
    isr: {
      title: "כמה brokers יכולים ליפול?",
      task: String.raw`<p>topic עם <code>replication.factor=3</code>, <code>min.insync.replicas=2</code>, והמפיק עם <code>acks=all</code>. כמה רפליקות של partition יכולות להיות למטה, וה-partition עדיין יקבל כתיבות?</p>`,
      answer: 1, tol: 0, placeholder: "מספר",
      solution: String.raw`<p>צריך לפחות 2 ב-ISR. מתוך 3, אחת יכולה ליפול. אם שתיים נופלות, כתיבות נדחות (<code>NotEnoughReplicas</code>), אבל עדיין אפשר לקרוא. זו בחירה ב-consistency על פני availability. עם <code>min.insync.replicas=1</code> היינו ממשיכים לכתוב, עם סיכון לאובדן.</p>`,
    },
    storage: {
      title: "כמה דיסק צריך?",
      task: String.raw`<p>10,000 הודעות בשנייה, 1KB כל אחת, retention של 7 ימים, replication factor 3. כמה <b>TB</b> בערך (1TB = \(10^{12}\) בייט)?</p>`,
      answer: 10000 * 1000 * 7 * 86400 * 3 / 1e12, tol: 0.03, placeholder: "TB",
      solution: String.raw`<p>\(10^4 \times 10^3 \times 604{,}800 \times 3 \approx 1.81\times10^{13}\) בייט ≈ <b>18 TB</b> (לפני דחיסה, שבדרך כלל מורידה פי 3–5). זה מתחלק בין כל ה-brokers.</p>`,
    },
    parts: {
      title: "כמה partitions?",
      task: String.raw`<p>יעד: 300 MB/s. producer מגיע ל-50 MB/s ל-partition, וצרכן (עם עיבוד המודל) רק ל-15 MB/s ל-partition. מה המספר המינימלי של partitions?</p>`,
      answer: 20, tol: 0, placeholder: "מספר",
      hint: String.raw`<p>גם המפיקים וגם הצרכנים צריכים לעמוד ביעד. איזה מהם צוואר הבקבוק?</p>`,
      solution: String.raw`<p>\(\max(300/50,\ 300/15) = \max(6, 20) = 20\). הצרכן קובע. בפועל לוקחים מרווח לגדילה (למשל 30–40), כי הגדלה מאוחרת שוברת את המיפוי של keys. אבל לא אלפים: כל partition עולה file handles, זיכרון וזמן recovery.</p>`,
    },
  },
  quiz: [
    { q: "topic עם 6 partitions, וקבוצת צרכנים עם 8 צרכנים. מה קורה?",
      o: ["כל הצרכנים מתחלקים בעבודה שווה", "2 צרכנים יישארו מובטלים", "Kafka יוסיף 2 partitions אוטומטית", "יש שגיאה"], a: 1,
      why: "בתוך קבוצה, partition שייך לצרכן אחד. מספר ה-partitions הוא תקרת המקביליות. הצרכנים העודפים הם hot standby." },
    { q: "איך מבטיחים שכל האירועים של אותה הזמנה יעובדו לפי הסדר?",
      o: ["להגדיר topic עם partition אחד", "להשתמש ב-acks=all", "להשתמש ב-order_id כ-key של ההודעה", "להפעיל log compaction"], a: 2,
      why: "אותו key ⇒ אותו partition ⇒ סדר נשמר. partition אחד עובד גם, אבל הורג את המקביליות." },
    { q: "הצרכן מעבד הודעה, כותב ל-DB, ונופל לפני ה-commit של ה-offset. מה יקרה?",
      o: ["ההודעה תאבד כי היא כבר נקראה", "Kafka יזהה את הקריסה ויבטל את הכתיבה ל-DB", "ההודעה תעובד שוב, ולכן הכתיבה צריכה להיות אידמפוטנטית", "שום דבר, ה-offset נשמר אוטומטית בקריאה"], a: 2,
      why: "זה at-least-once. אחרי rebalance הצרכן הבא מתחיל מה-offset האחרון שעשו לו commit. upsert לפי מזהה הודעה פותר כפילויות." },
    { q: "מה התפקיד של min.insync.replicas יחד עם acks=all?",
      o: ["קובע את מספר הצרכנים המקסימלי בכל קבוצה", "קובע כמה רפליקות חייבות לאשר כתיבה כדי שתצליח", "קובע כמה זמן שומרים הודעות לפני מחיקה", "קובע לכמה partitions מחולק כל topic"], a: 1,
      why: "בלי min.insync, acks=all עם ISR של רפליקה אחת שקול ל-acks=1. השילוב RF=3/min=2 הוא הסטנדרט." },
    { q: "מה log compaction שומר?",
      o: ["רק את ההודעות מהשבוע האחרון", "הודעות דחוסות ב-gzip", "את כל ההודעות לנצח", "לפחות את הערך האחרון לכל key"], a: 3,
      why: "מתאים ל-changelog של מצב: הערך העדכני של כל ישות. Tombstone (value=null) מוחק key." },
    { q: "מתי Kafka באמת נותן exactly-once?",
      o: ["תמיד, כי זו ברירת המחדל מאז Kafka 3", "ב-read-process-write בין topics בטרנזקציה, עם read_committed", "כשמשתמשים ב-acks=all ו-min.insync.replicas=2", "כשיש partition אחד, כי אז הסדר מובטח"], a: 1,
      why: "EOS מכסה read-process-write בתוך Kafka. כתיבה למערכת חיצונית דורשת dedup או אידמפוטנטיות בצד שלה." },
    { q: "ה-consumer lag גדל בהתמדה. מה המשמעות?",
      o: ["הצרכנים לא עומדים בקצב ההודעות שנכנסות", "יש יותר מדי partitions לכל צרכן בקבוצה", "ה-retention קצר מדי ומוחק הודעות", "המפיקים נכשלים ושולחים שוב את אותן הודעות"], a: 0,
      why: "Lag = כמה הודעות ממתינות. אם הוא עולה, צריך לזרז עיבוד או להוסיף צרכנים (עד מספר ה-partitions). ואם הוא עובר את ה-retention, הודעות יימחקו לפני שעובדו." },
  ],
  open: [
    { q: "הסבר איך Kafka מבטיח עמידות (durability) וזמינות.",
      a: String.raw`<p>כל partition משוכפל ל-RF brokers (בדרך כלל 3), ב-racks או AZs שונים. כתיבות עוברות ל-leader, וה-followers מעתיקים. ה-ISR הוא הרפליקות המעודכנות.</p>
      <p>עם <code>acks=all</code> ו-<code>min.insync.replicas=2</code>, הודעה מאושרת רק אחרי שלפחות 2 רפליקות כתבו אותה, כך שנפילת broker לא מאבדת אותה. כשה-leader נופל, ה-controller (KRaft) בוחר leader חדש מה-ISR, והלקוחות מתעדכנים ב-metadata ועוברים אליו.</p>
      <p>טרייד-אוף: אם ה-ISR קטן מ-min.insync, הכתיבות נדחות (עדיפות ל-consistency). Unclean leader election מאפשר זמינות במחיר אובדן הודעות.</p>` },
    { q: "תכנן pipeline שלוקח clickstream מהאתר ומעדכן feature של 'מספר קליקים ב-5 דקות האחרונות' עבור מודל המלצות.",
      a: String.raw`<ol class="tight"><li>ה-frontend/backend שולח אירועים ל-topic <code>clicks</code>, עם <b>key = user_id</b> (סדר וקיבוץ לפי משתמש), schema ב-Schema Registry.</li>
      <li><b>Flink</b> (או Kafka Streams) קורא, עושה sliding/hopping window של 5 דקות לפי <b>event time</b> עם watermarks (אירועים מגיעים באיחור), ומחזיק state לפי user_id.</li>
      <li>התוצאה נכתבת ל-<b>online feature store</b> (Redis) עם TTL, ובמקביל ל-topic שנשמר ל-offline store לאימון (point-in-time).</li>
      <li><b>אמינות</b>: checkpoints ב-Flink, at-least-once + כתיבה אידמפוטנטית (set, לא increment) ל-Redis.</li>
      <li><b>ניטור</b>: consumer lag, freshness של ה-feature (גיל הערך בזמן הקריאה), וקצב האירועים.</li></ol>` },
    { q: "מתי היית בוחר Kafka ומתי תור רגיל כמו RabbitMQ או SQS?",
      a: String.raw`<p><b>Kafka</b>: כשהנתונים הם <b>זרם אירועים</b> שכמה מערכות צריכות (fan-out), כשצריך replay או היסטוריה, throughput גבוה מאוד, סדר לפי key, או אינטגרציה עם stream processing ו-CDC.</p>
      <p><b>תור</b>: כשההודעה היא <b>משימה</b> שצריך לבצע פעם אחת על ידי worker כלשהו: ack לכל הודעה, retries ו-DLQ פר הודעה, priority, delayed messages, בלי צורך בסדר או ב-replay. פשוט יותר לתפעול.</p>
      <p>ואם המשימה היא תהליך רב-שלבי עם state, המתנות ופיצויים, אף אחד מהם לא מספיק לבד: זה מקום ל-workflow engine כמו Temporal.</p>` },
  ],
});

/* ---------- widget: partitions vs consumers ---------- */
G.widget("kgroups", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Partitions, צרכנים ו-lag</h3>
    <div class="sub">כל צרכן מעבד עד 100 הודעות בשנייה. ההודעות מתחלקות שווה בין ה-partitions. שנה את המספרים וראה מי עובד, מי מובטל, והאם ה-lag גדל.</div>
    <div class="ctrl">
      <label>Partitions <input type="range" min="1" max="12" step="1" value="6"><output></output></label>
      <label>צרכנים בקבוצה <input type="range" min="1" max="12" step="1" value="4"><output></output></label>
      <label>קצב כניסה (msg/s) <input type="range" min="50" max="1200" step="50" value="350"><output></output></label>
    </div>
    <svg viewBox="0 0 400 200" role="img" aria-label="הקצאת partitions לצרכנים"></svg>
    <div class="stats">
      <div class="stat"><b data-s="idle"></b><small>צרכנים מובטלים</small></div>
      <div class="stat"><b data-s="thr"></b><small>קצב עיבוד (msg/s)</small></div>
      <div class="stat"><b data-s="lag"></b><small>שינוי ב-lag לשנייה</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const ins = [...el.querySelectorAll("input")];
  const svg = el.querySelector("svg");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const COLS = ["var(--accent)", "var(--warm)", "var(--ok)", "var(--bad)", "var(--cool)", "#9b59b6", "#16a085", "#d35400", "#7f8c8d", "#c0392b", "#2c3e50", "#8e44ad"];
  const CAP = 100;
  function draw() {
    const [P, C, rate] = ins.map(i => +i.value);
    ins.forEach(i => i.nextElementSibling.textContent = i.value);
    // Range assignor: contiguous blocks, first (P % C) consumers get one extra.
    const owner = [];
    const base = Math.floor(P / C), extra = P % C;
    let p = 0;
    for (let c = 0; c < C; c++) { const n = base + (c < extra ? 1 : 0); for (let k = 0; k < n; k++) owner[p++] = c; }
    const perPart = rate / P;
    let thr = 0;
    const loads = [];
    for (let c = 0; c < C; c++) {
      const n = owner.filter(o => o === c).length;
      const demand = n * perPart;
      loads.push({ n, demand, done: Math.min(CAP, demand) });
      thr += Math.min(CAP, demand);
    }
    const idle = loads.filter(l => l.n === 0).length;
    // Draw partitions (top) and consumers (bottom) with links.
    const pw = 400 / P, cw = 400 / C;
    let h = `<text x="200" y="14" class="d-small" text-anchor="middle">Partitions</text><text x="200" y="196" class="d-small" text-anchor="middle">Consumers</text>`;
    for (let i = 0; i < P; i++) {
      const c = owner[i], x = i * pw + pw / 2, xc = c * cw + cw / 2;
      h += `<line x1="${x}" y1="58" x2="${xc}" y2="130" stroke="${COLS[c % COLS.length]}" stroke-width="2" opacity=".6"/>`;
    }
    for (let i = 0; i < P; i++) {
      const c = owner[i];
      h += `<rect x="${i * pw + 3}" y="22" width="${pw - 6}" height="36" rx="6" fill="${COLS[c % COLS.length]}" fill-opacity=".25" stroke="${COLS[c % COLS.length]}"/>
            <text x="${i * pw + pw / 2}" y="45" class="d-small" text-anchor="middle">P${i}</text>`;
    }
    for (let c = 0; c < C; c++) {
      const l = loads[c], busy = l.n ? Math.min(1, l.demand / CAP) : 0;
      const col = l.n ? COLS[c % COLS.length] : "var(--line)";
      h += `<rect x="${c * cw + 3}" y="130" width="${cw - 6}" height="46" rx="6" fill="var(--card)" stroke="${col}" stroke-width="2" ${l.n ? "" : 'stroke-dasharray="4 3"'}/>
            <rect x="${c * cw + 5}" y="${174 - 42 * busy}" width="${cw - 10}" height="${42 * busy}" rx="4" fill="${l.demand > CAP ? "var(--bad)" : col}" fill-opacity=".35"/>
            <text x="${c * cw + cw / 2}" y="158" class="d-small" text-anchor="middle">${l.n ? "C" + c : "idle"}</text>`;
    }
    svg.innerHTML = h;
    const growth = rate - thr;
    q("idle").textContent = idle;
    q("thr").textContent = Math.round(thr);
    q("lag").textContent = growth > 0.5 ? "+" + Math.round(growth) : "0";
    let msg;
    if (growth > 0.5 && C < P) msg = "📈 ה-lag גדל. הוספת צרכנים תעזור (עד " + P + ", מספר ה-partitions).";
    else if (growth > 0.5) msg = "📈 ה-lag גדל, ויש כבר צרכן לכל partition. עוד צרכנים לא יעזרו: צריך עוד partitions, או עיבוד מהיר יותר (batching, מודל קל יותר).";
    else if (idle > 0) msg = `😴 ${idle} צרכנים לא קיבלו partition. הם ממתינים כגיבוי למקרה של נפילה.`;
    else if (P % C !== 0) msg = "⚖️ החלוקה לא שווה: לחלק מהצרכנים יש partition נוסף. עדיף שמספר ה-partitions יתחלק במספר הצרכנים.";
    else msg = "✅ יציב: הצרכנים עומדים בקצב והעומס מאוזן.";
    q("msg").textContent = msg;
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
