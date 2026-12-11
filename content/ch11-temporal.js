/* Chapter 11: Temporal */
G.chapter({
  id: "temporal",
  group: "sys",
  title: "Temporal",
  sub: "Durable execution: Workflows, Activities, Event History ו-Replay, דטרמיניזם, Retries, Signals ו-Sagas",
  main: true,
  intro: String.raw`Temporal פותר בעיה שכל מפתח Backend מכיר: תהליך של כמה שלבים, עם קריאות לשירותים חיצוניים, המתנות של שעות או ימים, ו-retries. בדרך כלל זה נגמר בתורים, cron jobs, טבלת status ו-if-ים. ב-Temporal כותבים את התהליך כקוד רגיל, והמערכת מבטיחה שהוא ירוץ עד הסוף, גם אם שרתים קורסים באמצע.`,
  html: String.raw`
  <h2>הבעיה</h2>
  <div class="concept">
    <p>נניח pipeline לאימון מודל: לשלוף נתונים (10 דק'), לאמן על GPU (6 שעות), להעריך, <b>לחכות לאישור</b> של data scientist (אולי יומיים), לפרוס canary, לחכות שעה ולבדוק מדדים, ולקדם או לבצע rollback.</p>
    <p>מה קורה כשה-worker קורס אחרי 5 שעות אימון? כשה-API של הפריסה מחזיר 503? איפה שומרים שאנחנו "מחכים לאישור"? הפתרון הקלאסי: טבלת <code>jobs</code> עם עמודת status, תור, cron שבודק timeouts, וקוד retries בכל מקום. מסובך, ומלא באגים בדיוק במקרי הקצה.</p>
    <div class="note key"><b>הרעיון של Temporal: Durable Execution.</b> אתה כותב פונקציה רגילה עם <code>await</code>, <code>sleep</code> ו-<code>try/catch</code>. Temporal שומר כל צעד שהושלם, ואם התהליך קורס, הוא ממשיך מאותה נקודה בדיוק, עם אותם משתנים מקומיים, כאילו כלום לא קרה.</div>
  </div>

  <h2>הארכיטקטורה</h2>
  <figure class="diagram">
    <svg viewBox="0 0 720 220" role="img" aria-label="ארכיטקטורת Temporal" direction="ltr">
      <defs><marker id="ar11" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--ink-soft)"/></marker></defs>
      <rect x="10" y="80" width="130" height="56" rx="10" class="d-box"/><text x="75" y="104" class="d-label" text-anchor="middle">Client</text><text x="75" y="122" class="d-small" text-anchor="middle">API / CLI / Kafka</text>
      <rect x="190" y="20" width="300" height="180" rx="14" class="d-acc" fill-opacity=".4"/><text x="340" y="42" class="d-label" text-anchor="middle">Temporal Service</text>
      <rect x="210" y="58" width="125" height="40" rx="8" class="d-box"/><text x="272" y="83" class="d-small" text-anchor="middle">Frontend (gRPC)</text>
      <rect x="345" y="58" width="125" height="40" rx="8" class="d-box"/><text x="407" y="83" class="d-small" text-anchor="middle">History</text>
      <rect x="210" y="108" width="125" height="40" rx="8" class="d-box"/><text x="272" y="133" class="d-small" text-anchor="middle">Matching (Task Queues)</text>
      <rect x="345" y="108" width="125" height="40" rx="8" class="d-box"/><text x="407" y="133" class="d-small" text-anchor="middle">Timers / Visibility</text>
      <rect x="250" y="158" width="180" height="32" rx="8" class="d-warm"/><text x="340" y="179" class="d-small" text-anchor="middle">DB: Postgres / Cassandra</text>
      <rect x="540" y="30" width="170" height="70" rx="10" class="d-ok"/><text x="625" y="55" class="d-label" text-anchor="middle">Worker (your code)</text><text x="625" y="75" class="d-small" text-anchor="middle">workflows + activities</text><text x="625" y="90" class="d-small" text-anchor="middle">CPU pool</text>
      <rect x="540" y="120" width="170" height="70" rx="10" class="d-ok"/><text x="625" y="145" class="d-label" text-anchor="middle">Worker (your code)</text><text x="625" y="165" class="d-small" text-anchor="middle">GPU activities</text><text x="625" y="180" class="d-small" text-anchor="middle">task queue: gpu</text>
      <path d="M140 108H208" class="d-line" marker-end="url(#ar11)"/>
      <path d="M538 65H472" class="d-line" marker-end="url(#ar11)"/><path d="M538 155H472" class="d-line" marker-end="url(#ar11)"/>
      <text x="505" y="58" class="d-small" text-anchor="middle">poll</text><text x="505" y="148" class="d-small" text-anchor="middle">poll</text>
    </svg>
    <figcaption>השרת של Temporal לא מריץ את הקוד שלך. הוא שומר את ה-history ומחלק משימות דרך task queues. ה-workers הם תהליכים שלך (בכל שפה: Go, Java, Python, TypeScript, .NET), שמושכים (poll) משימות ומחזירים תוצאות. כדי לגדול, מוסיפים workers.</figcaption>
  </figure>

  <h2>Workflow ו-Activity</h2>
  <div class="table-wrap"><table>
    <thead><tr><th></th><th>Workflow</th><th>Activity</th></tr></thead>
    <tbody>
      <tr><td><b>מה זה</b></td><td>קוד התזמור: הלוגיקה, הסדר, ההחלטות</td><td>יחידת עבודה עם side effects: קריאה ל-API, DB, אימון, שליחת מייל</td></tr>
      <tr><td><b>כללים</b></td><td><b>חייב להיות דטרמיניסטי</b>. בלי I/O, בלי זמן מערכת, בלי random</td><td>הכול מותר</td></tr>
      <tr><td><b>כשל</b></td><td>לא "נכשל" מקריסת worker; ממשיך ב-replay</td><td>נכשל ומנוסה שוב לפי RetryPolicy</td></tr>
      <tr><td><b>הבטחה</b></td><td>רץ עד הסוף (ימים, חודשים)</td><td><b>at-least-once</b>, ולכן חייב להיות <b>אידמפוטנטי</b></td></tr>
      <tr><td><b>משך</b></td><td>בלי הגבלה (עם Continue-As-New)</td><td>מוגבל ב-timeouts; ארוך ⇒ heartbeats</td></tr>
    </tbody>
  </table></div>

  <pre><code><span class="c"># Python SDK</span>
<span class="k">@activity.defn</span>
async def train_model(cfg: TrainConfig) -&gt; str:
    for epoch in range(cfg.epochs):
        ...                                     <span class="c"># real work on the GPU</span>
        activity.heartbeat(epoch)               <span class="c"># "I'm alive" + progress</span>
    return upload_checkpoint()                  <span class="c"># returns a model URI</span>

<span class="k">@workflow.defn</span>
class TrainingPipeline:
    def __init__(self):
        self.approved = None
        self.stage = "starting"      <span class="c"># a query may arrive before run() sets it</span>

    <span class="k">@workflow.signal</span>
    def review(self, ok: bool): self.approved = ok

    <span class="k">@workflow.query</span>
    def status(self) -&gt; str: return self.stage

    <span class="k">@workflow.run</span>
    async def run(self, cfg: TrainConfig) -&gt; str:
        self.stage = "data"
        ds = await workflow.execute_activity(prepare_data, cfg,
                 start_to_close_timeout=timedelta(minutes=30))
        self.stage = "train"
        uri = await workflow.execute_activity(train_model, cfg,
                 task_queue="gpu",
                 start_to_close_timeout=timedelta(hours=8),
                 heartbeat_timeout=timedelta(minutes=2),
                 retry_policy=RetryPolicy(maximum_attempts=3))
        metrics = await workflow.execute_activity(evaluate, uri, ...)
        if metrics.auc &lt; cfg.min_auc:
            return "rejected"
        self.stage = "awaiting approval"
        <span class="c"># Durable wait: no worker holds this. Could be 3 days.</span>
        try:
            await workflow.wait_condition(lambda: self.approved is not None,
                                          timeout=timedelta(days=3))
        except asyncio.TimeoutError:    <span class="c"># raised when the timeout passes</span>
            return "no review in 3 days"
        if not self.approved:
            return "rejected by reviewer"
        await workflow.execute_activity(deploy_canary, uri, ...)
        await workflow.sleep(timedelta(hours=1))           <span class="c"># durable timer</span>
        ...</code></pre>
  <div class="note interview"><b>בראיון:</b> שים לב מה <b>אין</b> כאן: טבלת status, cron, תור, קוד retries. ה-<code>sleep</code> של שעה וה-<code>wait_condition</code> של 3 ימים לא תופסים worker. הם נשמרים כ-timer בשרת, וה-workflow "מתעורר" כשצריך, אפילו על worker אחר.</div>

  <h2>Event History ו-Replay: איך זה עובד</h2>
  <div class="concept">
    <p>כל דבר שקורה ל-workflow נרשם כ-<b>event</b> ב-history שלו בשרת: <code>WorkflowExecutionStarted</code>, <code>ActivityTaskScheduled</code>, <code>ActivityTaskCompleted</code> (עם התוצאה), <code>TimerStarted</code>, <code>WorkflowExecutionSignaled</code>…</p>
    <p>כשה-worker קורס, worker אחר לוקח את ה-workflow ו<b>מריץ את הקוד מההתחלה</b>. אבל כל פעם שהקוד מבקש להריץ activity שכבר מופיעה ב-history כ"הושלמה", ה-SDK <b>לא מריץ אותה שוב</b>. הוא מחזיר מיד את התוצאה השמורה. כך הקוד "מדלג" עד לנקודה שבה עצר, עם כל המשתנים המקומיים משוחזרים, וממשיך משם.</p>
    <p>זה גם הסבר ל<b>דטרמיניזם</b>: ה-replay עובד רק אם הקוד מקבל את אותן החלטות בדיוק בכל ריצה. אם בריצה המקורית <code>random()</code> החזיר 0.3 והקוד הריץ activity A, וב-replay הוא החזיר 0.8 והקוד מבקש activity B, ה-SDK רואה שהפקודה לא תואמת את ה-history וזורק <b>non-determinism error</b>.</p>
    <div class="note ee"><b>מהתואר בחשמל:</b> זו מכונת מצבים שה-history הוא רצף הכניסות שלה. מאותו מצב התחלתי, אותה סדרת כניסות חייבת להוביל לאותו מצב. רכיב לא דטרמיניסטי במשוב שובר את השחזור.</div>
  </div>
  <div data-widget="replay"></div>

  <div class="concept">
    <h3>כללי הדטרמיניזם בקוד workflow</h3>
    <div class="table-wrap"><table>
      <thead><tr><th>❌ אסור</th><th>✅ במקום</th></tr></thead>
      <tbody>
        <tr><td><code>datetime.now()</code>, <code>Date.now()</code></td><td><code>workflow.now()</code> (הזמן מה-history)</td></tr>
        <tr><td><code>random()</code>, <code>uuid4()</code></td><td><code>workflow.random()</code>, <code>workflow.uuid4()</code>, או side effect</td></tr>
        <tr><td><code>time.sleep()</code></td><td><code>workflow.sleep()</code> (durable timer)</td></tr>
        <tr><td>HTTP, DB, קבצים, משתני סביבה</td><td>activity</td></tr>
        <tr><td>threads, איטרציה על dict/set בסדר לא מובטח</td><td>ה-API האסינכרוני של ה-SDK, סדר מפורש</td></tr>
        <tr><td>לשנות את סדר הקריאות בקוד ולפרוס כשיש workflows רצים</td><td><b>Versioning</b>: <code>workflow.patched("v2")</code> / <code>GetVersion</code>, או Worker Versioning</td></tr>
      </tbody>
    </table></div>
    <p>ה-SDK של Python ו-TypeScript מריצים את קוד ה-workflow ב-sandbox שתופס חלק מהטעויות האלה. ושווה להריץ <b>replay tests</b> ב-CI: לוקחים histories אמיתיים מייצור ומריצים מולם את הקוד החדש.</p>
  </div>

  <h2>Retries ו-Timeouts</h2>
  <div class="concept">
    <p>ל-activities יש <b>RetryPolicy</b> כברירת מחדל: ניסיונות בלי הגבלה, עם exponential backoff.</p>
    <ul class="tight">
      <li><code>initial_interval</code> (1s), <code>backoff_coefficient</code> (2.0), <code>maximum_interval</code> (100× ההתחלתי), <code>maximum_attempts</code> (0 = בלי הגבלה), <code>non_retryable_error_types</code> (למשל "כרטיס אשראי לא תקין": אין טעם לנסות שוב).</li>
    </ul>
    <div class="table-wrap"><table>
      <thead><tr><th>Activity timeout</th><th>מודד</th><th>למה</th></tr></thead>
      <tbody>
        <tr><td><b>Start-To-Close</b></td><td>ניסיון בודד, מרגע שה-worker התחיל</td><td>לזהות worker שקרס או נתקע. <b>תמיד</b> להגדיר (או Schedule-To-Close)</td></tr>
        <tr><td><b>Schedule-To-Close</b></td><td>כל הניסיונות יחד, כולל המתנה בתור</td><td>"עד מתי זה עדיין רלוונטי"</td></tr>
        <tr><td><b>Schedule-To-Start</b></td><td>זמן המתנה בתור</td><td>לזהות שאין workers (נדיר)</td></tr>
        <tr><td><b>Heartbeat</b></td><td>זמן מקסימלי בין heartbeats</td><td>activity ארוך (אימון של 8 שעות): זיהוי קריסה תוך 2 דקות ולא 8 שעות, ו-retry שממשיך מה-epoch האחרון לפי ה-heartbeat details</td></tr>
      </tbody>
    </table></div>
    <div class="note trap"><b>מלכודת:</b> בגלל ה-retries, activity עלול לרוץ יותר מפעם אחת: ה-worker סיים לחייב את הכרטיס וקרס לפני שדיווח. לכן activities חייבים להיות <b>אידמפוטנטיים</b>: idempotency key (למשל workflow ID + activity ID) ב-API של התשלומים, upsert ב-DB.</div>
  </div>
  <div data-ex="retry"></div>

  <h2>תקשורת עם workflow רץ</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Signal</b>: הודעה אסינכרונית <b>שמשנה</b> state ("המשתמש אישר", "בטל"). נרשם ב-history. השולח לא מקבל תשובה.</li>
      <li><b>Query</b>: קריאה סינכרונית <b>לקריאת</b> state ("באיזה שלב אתה?"). לא משנה כלום ולא נרשם ב-history.</li>
      <li><b>Update</b>: סינכרוני <b>ומשנה</b> state, עם validator ועם ערך חוזר. ("הוסף פריט לעגלה, והחזר את הסכום החדש".)</li>
    </ul>
  </div>

  <h2>יכולות נוספות שחשוב להכיר</h2>
  <div class="concept">
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>Workflow ID</dt><dd>מזהה עסקי שאתה בוחר (<code>order-123</code>). Temporal לא יפתח שני workflows רצים עם אותו ID, וזה dedup טבעי: לחיצה כפולה על "שלם" לא תתחיל שני תהליכים.</dd>
      <dt>Task Queue</dt><dd>תור משימות בשם. workers מאזינים לתורים ספציפיים, וכך מנתבים activities של GPU ל-workers עם GPU.</dd>
      <dt>Child Workflow</dt><dd>workflow שמתחיל workflow. לפיצול עבודה גדולה (fan-out לאלף shards) ולהגבלת גודל ה-history.</dd>
      <dt>Continue-As-New</dt><dd>ה-history מוגבל (אזהרות סביב 10K events, ומגבלה קשיחה סביב 50K events / 50MB). workflow שרץ "לנצח" (למשל לולאה שמעבדת הודעות) סוגר את הריצה ומתחיל ריצה חדשה עם אותו ID וה-state כקלט.</dd>
      <dt>Schedules</dt><dd>תחליף ל-cron, עם pause, backfill ומדיניות חפיפה.</dd>
      <dt>Search Attributes</dt><dd>שדות לחיפוש workflows ב-UI וב-API ("כל האימונים של מודל X שנכשלו").</dd>
      <dt>Local Activity</dt><dd>activity קצר שרץ באותו worker בלי סבב לשרת. מהיר יותר, פחות ערבויות.</dd>
    </dl>
  </div>

  <h2>Saga עם Temporal</h2>
  <div class="concept">
    <p>בפרק 9 ראינו Saga: רצף צעדים עם פעולות מפצות. ב-Temporal זה <code>try/except</code> רגיל:</p>
    <pre><code>compensations = []
try:
    await workflow.execute_activity(reserve_inventory, order, ...)
    compensations.append(release_inventory)
    await workflow.execute_activity(charge_card, order, ...)
    compensations.append(refund_card)
    await workflow.execute_activity(ship, order, ...)
except ActivityError:
    for comp in reversed(compensations):
        await workflow.execute_activity(comp, order, ...)
    raise</code></pre>
    <p>מכיוון שה-workflow עמיד, הפיצוי <b>יקרה</b> גם אם ה-worker קרס באמצע. וזה בדיוק החלק הקשה לממש לבד.</p>
  </div>

  <h2>Temporal מול כלים אחרים</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>כלי</th><th>מודל</th><th>מתי עדיף</th></tr></thead>
    <tbody>
      <tr><td><b>Kafka</b></td><td>זרם אירועים</td><td>להעביר אירועים בין מערכות. <b>משלים</b>, לא מתחרה: צרכן Kafka יכול להתחיל workflow או לשלוח לו signal, ו-activity יכול לפרסם לקפקא.</td></tr>
      <tr><td><b>Airflow</b></td><td>DAG מתוזמן (batch)</td><td>ETL יומי, תלויות בין טבלאות, צוותי data. Temporal עדיף לתהליכים דינמיים, מונחי אירועים, ארוכים, עם אינטראקציה (signals) ו-latency נמוך.</td></tr>
      <tr><td><b>Celery / RQ</b></td><td>task queue</td><td>משימות רקע עצמאיות וקצרות. בלי state בין משימות.</td></tr>
      <tr><td><b>AWS Step Functions</b></td><td>state machine ב-JSON, מנוהל</td><td>בתוך AWS ותהליכים פשוטים. Temporal: קוד אמיתי, בדיקות, כל ענן.</td></tr>
    </tbody>
  </table></div>

  <h2>Temporal ב-ML</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Training pipelines</b>: כמו בדוגמה. activities ארוכים עם heartbeats, task queue נפרד ל-GPU, אישור אנושי דרך signal, canary ו-rollback.</li>
      <li><b>Batch inference / backfills</b>: workflow הורה מפצל מיליון רשומות ל-child workflows או activities, עם שליטה בקצב (כדי לא להפיל את ה-DB) ו-resume אחרי כשל.</li>
      <li><b>LLM agents</b>: כל קריאה למודל וכל tool call הם activities. ה-agent שורד קריסות, rate limits (retries) ו-human-in-the-loop, וכל צעד נראה ב-history לדיבוג.</li>
      <li><b>Data pipelines מונחי אירועים</b>: קובץ חדש ב-S3 ⇒ workflow של validation, features ועדכון.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> משפט טוב לסיכום: "Temporal נותן לי durable execution: אני כותב את הלוגיקה העסקית כקוד רגיל, והוא אחראי על state, retries, timers ו-recovery. המחיר הוא שקוד ה-workflow חייב להיות דטרמיניסטי, וה-activities אידמפוטנטיים."</div>
  </div>
  `,
  exercises: {
    retry: {
      title: "חישוב backoff",
      task: String.raw`<p>RetryPolicy: <code>initial_interval=2s</code>, <code>backoff_coefficient=2</code>, <code>maximum_attempts=5</code>. כל ניסיון נכשל מיד. כמה <b>שניות</b> המתנה מצטברת יש בין הניסיון הראשון לחמישי?</p>`,
      answer: 30, tol: 0, placeholder: "שניות",
      hint: String.raw`<p>יש 4 המתנות בין 5 ניסיונות: 2, 4, …</p>`,
      solution: String.raw`<p>\(2 + 4 + 8 + 16 = 30\) שניות. אחרי הניסיון החמישי ה-activity נכשל סופית, והשגיאה (<code>ActivityError</code>) חוזרת לקוד ה-workflow, שמחליט מה לעשות, למשל saga compensation.</p>`,
    },
  },
  quiz: [
    { q: "למה אסור לקרוא ל-datetime.now() בתוך קוד workflow?",
      o: ["כי קריאה לשעון המערכת איטית בתוך ה-sandbox", "כי ב-replay הקוד יקבל זמן אחר ועלול להחליט אחרת", "כי Temporal לא תומך באזורי זמן שונים", "זה מותר, כל עוד לא שומרים את הערך במשתנה"], a: 1,
      why: "Replay מחייב שאותו קוד יקבל אותן החלטות. workflow.now() מחזיר את הזמן שנרשם ב-history." },
    { q: "Worker קרס באמצע workflow, אחרי ששתי activities כבר הושלמו. מה קורה?",
      o: ["ה-workflow נכשל וצריך להתחיל אותו מחדש", "שתי ה-activities ירוצו שוב על ה-worker החדש", "worker אחר עושה replay; התוצאות נלקחות מה-history", "צריך להפעיל אותו ידנית מה-UI של Temporal"], a: 2,
      why: "זה replay. ה-SDK מתאים כל פקודה בקוד לאירוע ב-history ומחזיר תוצאות שמורות, ואז ממשיך מהנקודה שבה עצר." },
    { q: "למה activity צריך להיות אידמפוטנטי?",
      o: ["כי הן at-least-once: עלולות לרוץ שוב אחרי קריסה", "כי activities של אותו workflow רצים במקביל", "כי זה מקצר את זמן ה-replay של ה-workflow", "זה לא נדרש, Temporal מבטיח exactly-once"], a: 0,
      why: "worker שקרס אחרי שחייב כרטיס אבל לפני שדיווח הצלחה ⇒ retry ⇒ חיוב כפול, אלא אם יש idempotency key." },
    { q: "Activity של אימון לוקח 6 שעות. איך מזהים מהר שה-worker מת?",
      o: ["Start-To-Close של 6 שעות על ה-activity", "Schedule-To-Start timeout קצר על התור", "Workflow execution timeout על כל התהליך", "Heartbeat timeout, עם heartbeat מתוך הלולאה"], a: 3,
      why: "בלי heartbeat, תגלה רק אחרי ה-Start-To-Close. עם heartbeat כל דקה ו-timeout של 2 דקות, הזיהוי מהיר, ואפשר גם לשמור התקדמות (epoch) ולהמשיך ממנה." },
    { q: "מה ההבדל בין Signal ל-Query?",
      o: ["אין הבדל, שניהם שולחים הודעה ל-workflow", "Signal משנה state אסינכרונית; Query קורא state בלי לשנות", "Query משנה state; Signal רק קורא אותו", "Signal עובד רק בין workflows, Query רק מה-client"], a: 1,
      why: "ואם צריך גם לשנות וגם לקבל תשובה סינכרונית, יש Update." },
    { q: "workflow שמעבד אירועים בלולאה אינסופית. מה הבעיה ואיך פותרים?",
      o: ["אין בעיה", "הוא תופס worker לתמיד; מריצים אותו כ-activity", "ה-history גדל ללא הגבלה; עושים Continue-As-New מדי פעם", "הוא לא דטרמיניסטי"], a: 2,
      why: "ל-history יש מגבלת גודל, ו-replay של history ענק איטי. Continue-As-New מתחיל ריצה טרייה עם אותו Workflow ID." },
    { q: "איך Temporal ו-Kafka בדרך כלל משתלבים?",
      o: ["Temporal מחליף את Kafka כי יש לו תורים משלו", "אי אפשר להשתמש בשניהם באותה מערכת", "Kafka מריץ את ה-workflows ו-Temporal שומר state", "Kafka מעביר אירועים; צרכן יכול להתחיל workflow או לשלוח signal"], a: 3,
      why: "Kafka = זרם האירועים. Temporal = תזמור תהליכים עם state. כלים משלימים." },
  ],
  open: [
    { q: "הסבר מה זה Temporal ואיך הוא שורד קריסות.",
      a: String.raw`<p>Temporal הוא פלטפורמת <b>durable execution</b>. כותבים workflow כקוד רגיל, שמתזמר activities (העבודה עם side effects). השרת שומר event history לכל workflow: כל activity שתוזמן והושלם (עם התוצאה), timers, signals.</p>
      <p>ה-workers (הקוד שלי) מושכים משימות מ-task queues. כש-worker קורס, worker אחר לוקח את ה-workflow ועושה <b>replay</b>: מריץ את הקוד מההתחלה, אבל במקום להריץ שוב activities שהושלמו, מקבל את התוצאות מה-history. כך המצב המקומי משוחזר במדויק והביצוע ממשיך מאותה נקודה.</p>
      <p>התנאים: קוד ה-workflow דטרמיניסטי, ו-activities אידמפוטנטיים (at-least-once עם retries).</p>` },
    { q: "תכנן תהליך onboarding של לקוח עסקי: יצירת חשבון, הקמת תשתית, שליחת מייל, המתנה לאימות (עד 7 ימים), ותזכורת אחרי 3 ימים.",
      a: String.raw`<p>Workflow אחד עם <b>Workflow ID = customer_id</b> (מונע כפילויות):</p>
      <ol class="tight"><li>activities: <code>create_account</code>, <code>provision_infra</code> (ארוך, עם heartbeat ו-retries), <code>send_welcome_email</code>. כל אחד אידמפוטנטי.</li>
      <li>המתנה: <code>wait_condition(verified, timeout=3 days)</code> בתוך <code>try</code>. בפייתון timeout זורק <code>asyncio.TimeoutError</code>; ב-<code>except</code> מריצים activity של תזכורת, ושוב המתנה של עד 4 ימים.</li>
      <li>האימות מגיע כ-<b>signal</b> מה-API כשהלקוח לוחץ על הקישור.</li>
      <li>אם לא אומת: saga compensation, מחיקת התשתית שהוקמה.</li>
      <li><b>Query</b> <code>status</code> למסך ב-admin.</li></ol>
      <p>בלי Temporal זה היה טבלה עם status, cron שסורק "מי מחכה 3 ימים", ותור. כאן זה 30 שורות קוד שקל לבדוק ב-unit test עם time skipping.</p>` },
    { q: "צריך לשנות לוגיקה של workflow, ויש אלפי workflows שרצים כבר שבועות. מה עושים?",
      a: String.raw`<p>שינוי שמשנה את סדר הפקודות (להוסיף activity, להחליף סדר) ישבור את ה-replay של workflows קיימים (non-determinism error).</p>
      <ul class="tight"><li><b>Patching</b>: <code>if workflow.patched("add-fraud-check"):</code> הקוד החדש, <code>else:</code> הישן. workflows ישנים ימשיכו בענף הישן, חדשים בחדש. כשכל הישנים מסתיימים, מוחקים את הענף הישן.</li>
      <li><b>Worker Versioning</b>: workflows קיימים נשארים על workers עם הגרסה הישנה, וחדשים מתחילים על הגרסה החדשה.</li>
      <li>לשינויים גדולים: workflow type חדש.</li>
      <li>ובכל מקרה: replay tests ב-CI מול histories אמיתיים מייצור.</li></ul>
      <p>שינויים בתוך activities (הלוגיקה שלהם) לא משפיעים על הדטרמיניזם, ואפשר לפרוס אותם חופשי.</p>` },
  ],
});

/* ---------- widget: crash & replay ---------- */
G.widget("replay", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>קריסה ו-Replay</h3>
    <div class="sub">הרץ את ה-workflow צעד אחר צעד. בכל רגע אפשר להפיל את ה-worker ולראות איך worker חדש משחזר את המצב מה-history, בלי להריץ שוב activities שהושלמו. נסה גם כשל זמני ב-activity.</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">
      <pre style="margin:0;font-size:13px" data-s="code"></pre>
      <div style="background:var(--ground);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:13px;direction:ltr;text-align:left;max-height:300px;overflow:auto" data-s="hist"></div>
    </div>
    <div class="btn-row start" style="margin-top:10px">
      <button type="button" class="btn primary small" data-a="next">▶ צעד הבא</button>
      <button type="button" class="btn ghost small" data-a="fail">⚡ כשל זמני בצעד הבא</button>
      <button type="button" class="btn badb small" data-a="crash">💥 הפל את ה-worker</button>
      <button type="button" class="btn okb small" data-a="signal">📨 signal: approve</button>
      <button type="button" class="btn ghost small" data-a="reset">↺ איפוס</button>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="worker"></b><small>worker פעיל</small></div>
      <div class="stat"><b data-s="events"></b><small>events ב-history</small></div>
      <div class="stat"><b data-s="execs"></b><small>הרצות של train_model</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const STEPS = [
    { line: 'ds = await activity(prepare_data)', kind: "act", name: "prepare_data", result: '"s3://ds/v42"' },
    { line: 'uri = await activity(train_model, ds)', kind: "act", name: "train_model", result: '"s3://models/m-17"' },
    { line: 'm = await activity(evaluate, uri)', kind: "act", name: "evaluate", result: "{auc: 0.91}" },
    { line: 'await wait_condition(approved)', kind: "signal" },
    { line: 'await activity(deploy_canary, uri)', kind: "act", name: "deploy_canary", result: '"ok"' },
    { line: 'return "deployed"', kind: "end" },
  ];
  let hist, pc, worker, execs, failNext, replayed, attempt, msg;
  function reset() {
    hist = ["WorkflowExecutionStarted"]; pc = 0; worker = 1; execs = {}; failNext = false; replayed = new Set(); attempt = 0;
    msg = "ה-workflow התחיל. לחץ \"צעד הבא\".";
    draw();
  }
  function next() {
    if (pc >= STEPS.length) return;
    const s = STEPS[pc];
    if (s.kind === "act") {
      if (!hist.includes(`ActivityTaskScheduled(${s.name})`)) hist.push(`ActivityTaskScheduled(${s.name})`);
      attempt++;
      execs[s.name] = (execs[s.name] || 0) + 1;
      hist.push(`ActivityTaskStarted(${s.name}, attempt=${attempt})`);
      if (failNext) {
        failNext = false;
        msg = `⚡ ${s.name} נכשל (timeout מול שירות חיצוני). ה-RetryPolicy יתזמן ניסיון נוסף אחרי backoff. ה-workflow עצמו לא נכשל. לחץ "צעד הבא" לניסיון הבא.`;
        draw(); return;
      }
      hist.push(`ActivityTaskCompleted(${s.name}) → ${s.result}`);
      attempt = 0;
      msg = `✅ ${s.name} הושלם והתוצאה נשמרה ב-history.`;
      pc++;
    } else if (s.kind === "signal") {
      if (!hist.some(h => h.startsWith("WorkflowExecutionSignaled"))) { msg = "⏳ ה-workflow ממתין לאישור. אף worker לא \"תקוע\" עליו. אפשר להפיל את ה-worker עכשיו ולראות שזה לא משנה. שלח signal כדי להמשיך."; draw(); return; }
      msg = "✅ התנאי מתקיים (ה-signal נרשם ב-history). ממשיכים.";
      pc++;
    } else {
      hist.push('WorkflowExecutionCompleted → "deployed"');
      msg = "🏁 ה-workflow הסתיים. שים לב: כל activity רץ פעם אחת (חוץ מניסיונות חוזרים אחרי כשל), גם אם הפלת workers באמצע.";
      pc++;
    }
    draw();
  }
  function crash() {
    if (pc >= STEPS.length) return;
    worker++;
    // Replay: re-run the code from the top; every completed activity is answered from history.
    replayed = new Set();
    let i = 0;
    for (; i < STEPS.length; i++) {
      const s = STEPS[i];
      if (s.kind === "act" && hist.includes(`ActivityTaskCompleted(${s.name}) → ${s.result}`)) { replayed.add(i); continue; }
      if (s.kind === "signal" && hist.some(h => h.startsWith("WorkflowExecutionSignaled")) && i < pc) { replayed.add(i); continue; }
      break;
    }
    pc = i;
    const n = replayed.size;
    msg = `💥 worker ${worker - 1} מת. worker ${worker} קרא ${hist.length} events והריץ את הקוד מההתחלה: ${n} שורות שוחזרו מה-history (מסומנות ↺) בלי להריץ שום activity שוב. ממשיכים מהשורה המודגשת.`;
    draw();
  }
  function signal() {
    if (hist.some(h => h.startsWith("WorkflowExecutionSignaled"))) return;
    hist.push("WorkflowExecutionSignaled(approve)");
    msg = "📨 ה-signal נרשם ב-history. גם אם הוא הגיע לפני שה-workflow הגיע לשורת ההמתנה, הוא לא יאבד.";
    draw();
  }
  function draw() {
    q("code").innerHTML = STEPS.map((s, i) => {
      const mark = replayed.has(i) ? "↺ " : i < pc ? "✓ " : i === pc ? "▶ " : "  ";
      const style = i === pc ? "background:var(--accent-soft);display:block;border-radius:4px" : i < pc ? "color:var(--ink-soft)" : "";
      return `<span style="${style}">${mark}${s.line.replace(/</g, "&lt;")}</span>`;
    }).join("\n");
    q("hist").innerHTML = hist.map((h, i) => `<div style="padding:1px 0;color:${/Completed|Signaled/.test(h) ? "var(--ok)" : /attempt=[2-9]/.test(h) ? "var(--warm)" : "var(--ink)"}">${i + 1}. ${h.replace(/</g, "&lt;")}</div>`).join("");
    q("hist").scrollTop = 1e6;
    q("worker").textContent = "#" + worker;
    q("events").textContent = hist.length;
    q("execs").textContent = execs.train_model || 0;
    q("msg").textContent = msg;
  }
  el.querySelector('[data-a="next"]').addEventListener("click", next);
  el.querySelector('[data-a="fail"]').addEventListener("click", () => { failNext = true; msg = "⚡ ה-activity הבא ייכשל בניסיון הראשון."; draw(); });
  el.querySelector('[data-a="crash"]').addEventListener("click", crash);
  el.querySelector('[data-a="signal"]').addEventListener("click", signal);
  el.querySelector('[data-a="reset"]').addEventListener("click", reset);
  reset();
});
