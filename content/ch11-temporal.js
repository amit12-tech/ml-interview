/* Chapter 11: Temporal */
G.chapter({
  id: "temporal",
  group: "sys",
  title: "Temporal",
  sub: "Durable execution: workflows, activities, event history and replay, determinism, retries, signals and sagas",
  main: true,
  intro: String.raw`Temporal solves a problem every backend developer knows: a process with several steps, calls to external services, waits of hours or days, and retries. It usually ends up as queues, cron jobs, a status table and a pile of ifs. In Temporal you write the process as ordinary code, and the system guarantees it runs to completion, even if servers crash in the middle.`,
  html: String.raw`
  <h2>The problem</h2>
  <div class="concept">
    <p>Picture a model training pipeline: fetch data (10 min), train on a GPU (6 hours), evaluate, <b>wait for approval</b> from a data scientist (maybe two days), deploy a canary, wait an hour and check the metrics, then promote or roll back.</p>
    <p>What happens when the worker crashes after 5 hours of training? When the deployment API returns 503? Where do you record that we are "waiting for approval"? The classic solution: a <code>jobs</code> table with a status column, a queue, a cron that checks for timeouts, and retry code everywhere. Complicated, and full of bugs exactly in the edge cases.</p>
    <div class="note key"><b>Temporal's idea: durable execution.</b> You write an ordinary function with <code>await</code>, <code>sleep</code> and <code>try/catch</code>. Temporal records every completed step, and if the process crashes, it resumes from exactly the same point, with the same local variables, as if nothing happened.</div>
  </div>

  <h2>The architecture</h2>
  <figure class="diagram">
    <svg viewBox="0 0 720 220" role="img" aria-label="Temporal architecture">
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
    <figcaption>The Temporal server doesn't run your code. It stores the history and hands out tasks through task queues. The workers are your processes (in any language: Go, Java, Python, TypeScript, .NET), which poll for tasks and report results. To scale, you add workers.</figcaption>
  </figure>

  <h2>Workflows and activities</h2>
  <div class="table-wrap"><table>
    <thead><tr><th></th><th>Workflow</th><th>Activity</th></tr></thead>
    <tbody>
      <tr><td><b>What it is</b></td><td>The orchestration code: the logic, the order, the decisions</td><td>A unit of work with side effects: an API call, the DB, training, sending an email</td></tr>
      <tr><td><b>Rules</b></td><td><b>Must be deterministic</b>. No I/O, no system time, no random</td><td>Anything goes</td></tr>
      <tr><td><b>Failure</b></td><td>Doesn't "fail" when a worker crashes; it continues via replay</td><td>Fails and is retried according to its RetryPolicy</td></tr>
      <tr><td><b>Guarantee</b></td><td>Runs to completion (days, months)</td><td><b>At-least-once</b>, so it must be <b>idempotent</b></td></tr>
      <tr><td><b>Duration</b></td><td>Unlimited (with Continue-As-New)</td><td>Bounded by timeouts; long ⇒ heartbeats</td></tr>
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
  <div class="note interview"><b>In the interview:</b> notice what is <b>not</b> here: a status table, a cron, a queue, retry code. The one-hour <code>sleep</code> and the three-day <code>wait_condition</code> don't hold a worker. They are stored as timers on the server, and the workflow "wakes up" when needed, even on a different worker.</div>

  <h2>Event history and replay: how it works</h2>
  <div class="concept">
    <p>Everything that happens to a workflow is recorded as an <b>event</b> in its history on the server: <code>WorkflowExecutionStarted</code>, <code>ActivityTaskScheduled</code>, <code>ActivityTaskCompleted</code> (with the result), <code>TimerStarted</code>, <code>WorkflowExecutionSignaled</code>…</p>
    <p>When the worker crashes, another worker picks up the workflow and <b>runs the code from the beginning</b>. But every time the code asks to run an activity that already appears in the history as "completed", the SDK <b>doesn't run it again</b>. It immediately returns the stored result. So the code "skips ahead" to the point where it stopped, with all local variables restored, and continues from there.</p>
    <p>This is also why <b>determinism</b> matters: replay only works if the code makes exactly the same decisions on every run. If in the original run <code>random()</code> returned 0.3 and the code ran activity A, and on replay it returns 0.8 and the code asks for activity B, the SDK sees that the command doesn't match the history and throws a <b>non-determinism error</b>.</p>
    <div class="note ee"><b>From your EE degree:</b> it is a state machine whose history is its input sequence. From the same initial state, the same input sequence must lead to the same state. A non-deterministic element in the feedback loop breaks the reconstruction.</div>
  </div>
  <div data-widget="replay"></div>

  <div class="concept">
    <h3>Determinism rules in workflow code</h3>
    <div class="table-wrap"><table>
      <thead><tr><th>❌ Not allowed</th><th>✅ Instead</th></tr></thead>
      <tbody>
        <tr><td><code>datetime.now()</code>, <code>Date.now()</code></td><td><code>workflow.now()</code> (time from the history)</td></tr>
        <tr><td><code>random()</code>, <code>uuid4()</code></td><td><code>workflow.random()</code>, <code>workflow.uuid4()</code>, or a side effect</td></tr>
        <tr><td><code>time.sleep()</code></td><td><code>workflow.sleep()</code> (a durable timer)</td></tr>
        <tr><td>HTTP, DB, files, environment variables</td><td>An activity</td></tr>
        <tr><td>Threads, iterating over a dict/set in no guaranteed order</td><td>The SDK's async API, explicit ordering</td></tr>
        <tr><td>Changing the order of calls and deploying while workflows are running</td><td><b>Versioning</b>: <code>workflow.patched("v2")</code> / <code>GetVersion</code>, or Worker Versioning</td></tr>
      </tbody>
    </table></div>
    <p>The Python and TypeScript SDKs run workflow code in a sandbox that catches some of these mistakes. And it's worth running <b>replay tests</b> in CI: take real histories from production and replay the new code against them.</p>
  </div>

  <h2>Retries and timeouts</h2>
  <div class="concept">
    <p>Activities have a <b>RetryPolicy</b> by default: unlimited attempts, with exponential backoff.</p>
    <ul class="tight">
      <li><code>initial_interval</code> (1s), <code>backoff_coefficient</code> (2.0), <code>maximum_interval</code> (100× the initial), <code>maximum_attempts</code> (0 = unlimited), <code>non_retryable_error_types</code> (for example "invalid credit card": no point in retrying).</li>
    </ul>
    <div class="table-wrap"><table>
      <thead><tr><th>Activity timeout</th><th>Measures</th><th>Why</th></tr></thead>
      <tbody>
        <tr><td><b>Start-To-Close</b></td><td>A single attempt, from when the worker started</td><td>Detect a worker that crashed or got stuck. <b>Always</b> set it (or Schedule-To-Close)</td></tr>
        <tr><td><b>Schedule-To-Close</b></td><td>All attempts together, including time waiting in the queue</td><td>"Until when is this still relevant"</td></tr>
        <tr><td><b>Schedule-To-Start</b></td><td>Time waiting in the queue</td><td>Detect that there are no workers (rare)</td></tr>
        <tr><td><b>Heartbeat</b></td><td>Maximum time between heartbeats</td><td>A long activity (8 hours of training): detect a crash within 2 minutes, not 8 hours, and retry from the last epoch using the heartbeat details</td></tr>
      </tbody>
    </table></div>
    <div class="note trap"><b>Trap:</b> because of retries, an activity may run more than once: the worker finished charging the card and crashed before reporting. So activities must be <b>idempotent</b>: an idempotency key (for example workflow ID + activity ID) in the payments API, an upsert in the DB.</div>
  </div>
  <div data-ex="retry"></div>

  <h2>Talking to a running workflow</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Signal</b>: an asynchronous message that <b>changes</b> state ("the user approved", "cancel"). Recorded in the history. The sender gets no answer.</li>
      <li><b>Query</b>: a synchronous call to <b>read</b> state ("which stage are you at?"). Changes nothing and isn't recorded in the history.</li>
      <li><b>Update</b>: synchronous <b>and</b> changes state, with a validator and a return value. ("Add an item to the cart, and return the new total.")</li>
    </ul>
  </div>

  <h2>More features worth knowing</h2>
  <div class="concept">
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>Workflow ID</dt><dd>A business identifier you choose (<code>order-123</code>). Temporal won't open two running workflows with the same ID, which is natural dedup: a double click on "Pay" won't start two processes.</dd>
      <dt>Task Queue</dt><dd>A named task queue. Workers listen on specific queues, which is how you route GPU activities to workers with GPUs.</dd>
      <dt>Child Workflow</dt><dd>A workflow that starts a workflow. For splitting up large work (fan-out to a thousand shards) and to limit history size.</dd>
      <dt>Continue-As-New</dt><dd>The history is limited (warnings around 10K events, and a hard limit around 50K events / 50MB). A workflow that runs "forever" (for example a loop that processes messages) closes its run and starts a new run with the same ID and the state as input.</dd>
      <dt>Schedules</dt><dd>A replacement for cron, with pause, backfill and an overlap policy.</dd>
      <dt>Search Attributes</dt><dd>Fields for searching workflows in the UI and API ("every failed training run of model X").</dd>
      <dt>Local Activity</dt><dd>A short activity that runs in the same worker without a round trip to the server. Faster, with fewer guarantees.</dd>
    </dl>
  </div>

  <h2>A saga with Temporal</h2>
  <div class="concept">
    <p>In the backend chapter we saw the saga: a sequence of steps with compensating actions. In Temporal it is a plain <code>try/except</code>:</p>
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
    <p>Because the workflow is durable, the compensation <b>will happen</b> even if the worker crashes in the middle. And that is exactly the hard part to build yourself.</p>
  </div>

  <h2>Temporal vs other tools</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>Tool</th><th>Model</th><th>When it's better</th></tr></thead>
    <tbody>
      <tr><td><b>Kafka</b></td><td>An event stream</td><td>Moving events between systems. <b>Complementary</b>, not a competitor: a Kafka consumer can start a workflow or signal it, and an activity can publish to Kafka.</td></tr>
      <tr><td><b>Airflow</b></td><td>A scheduled DAG (batch)</td><td>Daily ETL, dependencies between tables, data teams. Temporal is better for dynamic, event-driven, long-running processes with interaction (signals) and low latency.</td></tr>
      <tr><td><b>Celery / RQ</b></td><td>A task queue</td><td>Short, independent background tasks. No state between tasks.</td></tr>
      <tr><td><b>AWS Step Functions</b></td><td>A managed state machine in JSON</td><td>Inside AWS and for simple processes. Temporal: real code, tests, any cloud.</td></tr>
    </tbody>
  </table></div>

  <h2>Temporal in ML</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Training pipelines</b>: as in the example. Long activities with heartbeats, a separate task queue for GPUs, human approval via a signal, canary and rollback.</li>
      <li><b>Batch inference / backfills</b>: a parent workflow splits a million records into child workflows or activities, with rate control (so it doesn't take down the DB) and resume after failure.</li>
      <li><b>LLM agents</b>: every model call and every tool call is an activity. The agent survives crashes, rate limits (retries) and human-in-the-loop, and every step is visible in the history for debugging.</li>
      <li><b>Event-driven data pipelines</b>: a new file in S3 ⇒ a workflow for validation, features and updates.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> a good one-line summary: "Temporal gives me durable execution: I write the business logic as ordinary code, and it takes care of state, retries, timers and recovery. The price is that workflow code must be deterministic, and activities idempotent."</div>
  </div>
  `,
  exercises: {
    retry: {
      title: "Computing backoff",
      task: String.raw`<p>RetryPolicy: <code>initial_interval=2s</code>, <code>backoff_coefficient=2</code>, <code>maximum_attempts=5</code>. Every attempt fails immediately. How many <b>seconds</b> of total waiting are there between the first and the fifth attempt?</p>`,
      answer: 30, tol: 0, placeholder: "seconds",
      hint: String.raw`<p>There are 4 waits between 5 attempts: 2, 4, …</p>`,
      solution: String.raw`<p>\(2 + 4 + 8 + 16 = 30\) seconds. After the fifth attempt the activity fails for good, and the error (<code>ActivityError</code>) returns to the workflow code, which decides what to do, for example a saga compensation.</p>`,
    },
  },
  quiz: [
    { q: "Why must you not call datetime.now() inside workflow code?",
      o: ["Calling the system clock is slow inside the sandbox", "On replay the code would get a different time and might decide differently", "Temporal doesn't support different time zones", "It's allowed, as long as you don't store the value in a variable"], a: 1,
      why: "Replay requires the same code to make the same decisions. workflow.now() returns the time recorded in the history." },
    { q: "A worker crashed in the middle of a workflow, after two activities had already completed. What happens?",
      o: ["The workflow fails and has to be started again", "Both activities run again on the new worker", "Another worker replays it; the results come from the history", "It has to be restarted manually from the Temporal UI"], a: 2,
      why: "That's replay. The SDK matches each command in the code to an event in the history and returns stored results, then continues from where it stopped." },
    { q: "Why does an activity need to be idempotent?",
      o: ["Activities are at-least-once: they may run again after a crash", "Activities of the same workflow run in parallel", "It shortens the workflow's replay time", "It isn't needed, Temporal guarantees exactly-once"], a: 0,
      why: "A worker that crashed after charging a card but before reporting success ⇒ retry ⇒ a double charge, unless there's an idempotency key." },
    { q: "A training activity takes 6 hours. How do you detect quickly that the worker died?",
      o: ["A Start-To-Close of 6 hours on the activity", "A short Schedule-To-Start timeout on the queue", "A workflow execution timeout on the whole process", "A heartbeat timeout, with a heartbeat from inside the loop"], a: 3,
      why: "Without a heartbeat, you'd only find out after the Start-To-Close. With a heartbeat every minute and a 2-minute timeout, detection is fast, and you can also save progress (the epoch) and resume from it." },
    { q: "What is the difference between a Signal and a Query?",
      o: ["None, both send a message to the workflow", "A Signal changes state asynchronously; a Query reads state without changing it", "A Query changes state; a Signal only reads it", "Signals only work between workflows, Queries only from a client"], a: 1,
      why: "And if you need to both change state and get a synchronous answer, there's Update." },
    { q: "A workflow processes events in an infinite loop. What's the problem and how do you fix it?",
      o: ["There's no problem", "It holds a worker forever; run it as an activity", "The history grows without bound; Continue-As-New periodically", "It isn't deterministic"], a: 2,
      why: "The history has a size limit, and replaying a huge history is slow. Continue-As-New starts a fresh run with the same Workflow ID." },
    { q: "How do Temporal and Kafka usually fit together?",
      o: ["Temporal replaces Kafka because it has its own queues", "You can't use both in the same system", "Kafka runs the workflows and Temporal stores the state", "Kafka moves events; a consumer can start a workflow or send a signal"], a: 3,
      why: "Kafka = the event stream. Temporal = orchestrating stateful processes. Complementary tools." },
  ],
  open: [
    { q: "Explain what Temporal is and how it survives crashes.",
      a: String.raw`<p>Temporal is a <b>durable execution</b> platform. You write a workflow as ordinary code that orchestrates activities (the work with side effects). The server stores an event history for each workflow: every activity scheduled and completed (with its result), timers, signals.</p>
      <p>The workers (my code) poll task queues for tasks. When a worker crashes, another worker picks up the workflow and <b>replays</b> it: it runs the code from the start, but instead of re-running completed activities, it gets their results from the history. That restores the local state exactly, and execution continues from the same point.</p>
      <p>The conditions: workflow code is deterministic, and activities are idempotent (at-least-once with retries).</p>` },
    { q: "Design a business customer onboarding process: create an account, provision infrastructure, send an email, wait for verification (up to 7 days), and send a reminder after 3 days.",
      a: String.raw`<p>One workflow with <b>Workflow ID = customer_id</b> (prevents duplicates):</p>
      <ol class="tight"><li>Activities: <code>create_account</code>, <code>provision_infra</code> (long, with a heartbeat and retries), <code>send_welcome_email</code>. Each one idempotent.</li>
      <li>Waiting: <code>wait_condition(verified, timeout=3 days)</code> inside a <code>try</code>. In Python a timeout raises <code>asyncio.TimeoutError</code>; in the <code>except</code>, run a reminder activity, then wait again for up to 4 more days.</li>
      <li>Verification arrives as a <b>signal</b> from the API when the customer clicks the link.</li>
      <li>If not verified: saga compensation, tearing down the provisioned infrastructure.</li>
      <li>A <b>query</b> <code>status</code> for an admin screen.</li></ol>
      <p>Without Temporal this would be a table with a status, a cron that scans for "who's been waiting 3 days", and a queue. Here it's 30 lines of code that are easy to unit test with time skipping.</p>` },
    { q: "You need to change a workflow's logic, and thousands of workflows have been running for weeks. What do you do?",
      a: String.raw`<p>A change that alters the order of commands (adding an activity, reordering) will break replay for existing workflows (a non-determinism error).</p>
      <ul class="tight"><li><b>Patching</b>: <code>if workflow.patched("add-fraud-check"):</code> the new code, <code>else:</code> the old. Old workflows continue on the old branch, new ones on the new branch. Once all the old ones finish, delete the old branch.</li>
      <li><b>Worker Versioning</b>: existing workflows stay on workers running the old version, and new ones start on the new version.</li>
      <li>For large changes: a new workflow type.</li>
      <li>And in every case: replay tests in CI against real production histories.</li></ul>
      <p>Changes inside activities (their logic) don't affect determinism, and can be deployed freely.</p>` },
  ],
});

/* ---------- widget: crash & replay ---------- */
G.widget("replay", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Crash and replay</h3>
    <div class="sub">Run the workflow step by step. At any moment you can kill the worker and watch a new worker rebuild the state from the history, without re-running completed activities. Try a transient activity failure too.</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">
      <pre style="margin:0;font-size:13px" data-s="code"></pre>
      <div style="background:var(--ground);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:13px;max-height:300px;overflow:auto" data-s="hist"></div>
    </div>
    <div class="btn-row start" style="margin-top:10px">
      <button type="button" class="btn primary small" data-a="next">▶ Next step</button>
      <button type="button" class="btn ghost small" data-a="fail">⚡ Transient failure on next step</button>
      <button type="button" class="btn badb small" data-a="crash">💥 Kill the worker</button>
      <button type="button" class="btn okb small" data-a="signal">📨 Signal: approve</button>
      <button type="button" class="btn ghost small" data-a="reset">↺ Reset</button>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="worker"></b><small>Active worker</small></div>
      <div class="stat"><b data-s="events"></b><small>Events in the history</small></div>
      <div class="stat"><b data-s="execs"></b><small>Runs of train_model</small></div>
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
    msg = "The workflow started. Press \"Next step\".";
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
        msg = `⚡ ${s.name} failed (a timeout calling an external service). The RetryPolicy will schedule another attempt after a backoff. The workflow itself didn't fail. Press "Next step" for the next attempt.`;
        draw(); return;
      }
      hist.push(`ActivityTaskCompleted(${s.name}) → ${s.result}`);
      attempt = 0;
      msg = `✅ ${s.name} completed and its result was saved in the history.`;
      pc++;
    } else if (s.kind === "signal") {
      if (!hist.some(h => h.startsWith("WorkflowExecutionSignaled"))) { msg = "⏳ The workflow is waiting for approval. No worker is \"stuck\" on it. You can kill the worker now and see that it makes no difference. Send a signal to continue."; draw(); return; }
      msg = "✅ The condition holds (the signal is recorded in the history). Continuing.";
      pc++;
    } else {
      hist.push('WorkflowExecutionCompleted → "deployed"');
      msg = "🏁 The workflow finished. Notice: each activity ran once (apart from retries after a failure), even if you killed workers in the middle.";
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
    msg = `💥 Worker ${worker - 1} died. Worker ${worker} read ${hist.length} events and ran the code from the top: ${n} line${n === 1 ? " was" : "s were"} restored from the history (marked ↺) without re-running any activity. Continuing from the highlighted line.`;
    draw();
  }
  function signal() {
    if (hist.some(h => h.startsWith("WorkflowExecutionSignaled"))) return;
    hist.push("WorkflowExecutionSignaled(approve)");
    msg = "📨 The signal is recorded in the history. Even if it arrived before the workflow reached the wait line, it won't be lost.";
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
  el.querySelector('[data-a="fail"]').addEventListener("click", () => { failNext = true; msg = "⚡ The next activity will fail on its first attempt."; draw(); });
  el.querySelector('[data-a="crash"]').addEventListener("click", crash);
  el.querySelector('[data-a="signal"]').addEventListener("click", signal);
  el.querySelector('[data-a="reset"]').addEventListener("click", reset);
  reset();
});
