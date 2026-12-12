/* Chapter 8: MLOps / ML systems in production */
G.chapter({
  id: "mlops",
  group: "ml",
  title: "MLOps: Models in Production",
  sub: "Feature stores, training-serving skew, serving patterns, deployment, drift monitoring and retraining",
  main: true,
  intro: String.raw`This is the chapter where your Full Stack background is an advantage. An ML Engineer isn't judged on AUC but on a model that runs in production: stable, monitored and updatable. Only about 10% of the code in an ML system is the model itself.`,
  html: String.raw`
  <h2>The life cycle of a model</h2>
  <figure class="diagram">
    <svg viewBox="0 0 720 250" role="img" aria-label="ML system architecture">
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
    <figcaption>The flow: events → Kafka → feature computation → the feature store serves both training (offline) and serving (online) → a trained model is registered in the registry and deployed → monitoring, and feedback (labels) flows back into the data.</figcaption>
  </figure>

  <h2>Training-serving skew and the feature store</h2>
  <div class="concept">
    <p><b>Skew</b> = in production the model sees different data than it saw in training. The common cause: two different implementations of the same feature. In training it is SQL on the warehouse, and in production it is Python inside the service. A small difference (time zone, null handling, a 7-day window versus 7×24 hours) ⇒ quietly poor performance.</p>
    <p>A <b>feature store</b> (Feast, Tecton, Databricks, Vertex) solves this: one definition of a feature, two stores:</p>
    <ul class="tight">
      <li><b>Offline store</b>: full history, for training. Supports a <b>point-in-time join</b>: "what was the feature's value at the moment of the event", without leaking from the future.</li>
      <li><b>Online store</b>: the latest value only, in a fast key-value store (Redis, DynamoDB), read in milliseconds at prediction time.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> a cheaper solution that also works: <b>log the features at serving time</b> and train on them. That way what the model saw in production is exactly what it learns from.</div>
  </div>

  <h2>Serving patterns</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>Pattern</th><th>When</th><th>Example</th><th>Challenges</th></tr></thead>
    <tbody>
      <tr><td><b>Batch</b></td><td>The prediction doesn't need to be fresh to the second</td><td>Daily recommendations, churn scoring. A nightly Spark job → a table / Redis</td><td>Stale predictions, computing for users who won't show up</td></tr>
      <tr><td><b>Online (sync)</b></td><td>Depends on the request context</td><td>Fraud at payment time, search. REST/gRPC with a latency budget</td><td>p99 latency, autoscaling, cold start, expensive GPUs</td></tr>
      <tr><td><b>Streaming (async)</b></td><td>Reacting to events within seconds</td><td>A Kafka consumer that flags suspicious transactions and publishes to another topic</td><td>Ordering, exactly-once, backpressure</td></tr>
      <tr><td><b>Edge / on-device</b></td><td>Privacy, offline, zero latency</td><td>A phone keyboard, a camera</td><td>Model size, updates</td></tr>
    </tbody>
  </table></div>
  <div class="concept">
    <h3>Model servers</h3>
    <ul class="tight">
      <li>A small model (sklearn, XGBoost): can run directly inside a FastAPI service. Load it once at startup, not on every request!</li>
      <li>Heavy / GPU models: <b>Triton</b>, <b>TorchServe</b>, <b>KServe</b>, <b>BentoML</b>, <b>Ray Serve</b>, and for LLMs: <b>vLLM</b>. They provide <b>dynamic batching</b> (grouping requests that arrive together into a single GPU call), versioning and metrics.</li>
      <li>A latency budget: say 100ms in total. Network 10, feature lookup 15, model 30, business logic 10. Each component gets a budget, and you measure <b>p99</b>, not the mean.</li>
      <li>Fallback: if the model doesn't answer in time, return a default (a popular result, a simple rule). An ML system should never take down the product.</li>
    </ul>
  </div>
  <div data-ex="batch"></div>

  <h2>Safe deployment</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Shadow</b>: the new model gets the same traffic, its predictions are logged but not used. Check latency, errors and the prediction distribution against the old model. Zero risk to users.</li>
      <li><b>Canary</b>: 1% → 5% → 25% → 100%, with automatic rollback if metrics degrade.</li>
      <li><b>Blue-green</b>: two environments, switch traffic all at once, instant rollback.</li>
      <li><b>A/B test</b>: its goal is to measure business impact, not just stability. (See Probability and Statistics.)</li>
      <li><b>Multi-armed bandit</b>: gradually shifts traffic to the winning version during the experiment.</li>
    </ul>
    <p>A <b>model registry</b> (MLflow, W&amp;B, SageMaker): every model with a version, the data and code that produced it (git sha, dataset version), metrics, and a stage (staging/production). <b>Reproducibility</b>: pin the seed, library versions, and a snapshot of the data (DVC, Delta Lake time travel).</p>
  </div>

  <h2>Monitoring</h2>
  <div class="concept">
    <p>A model doesn't "break" with an exception. It just quietly starts being wrong. So you monitor at four layers:</p>
    <ol class="tight">
      <li><b>System</b>: latency (p50/p95/p99), throughput, errors, GPU/CPU/memory. Like any service.</li>
      <li><b>Data (input)</b>: missing values, ranges, schema, and <b>data drift</b>: the feature distribution changed (\(P(X)\)). Metrics: PSI, the KS test, KL/JS divergence.</li>
      <li><b>Predictions (output)</b>: prediction drift. If suddenly 30% of transactions are flagged instead of 2%, something happened.</li>
      <li><b>Performance</b>: when the labels arrive (sometimes weeks later, for example a chargeback), compute the real precision/recall. <b>Concept drift</b>: the relationship between X and y changed (\(P(y\mid X)\)): the fraudsters changed tactics.</li>
    </ol>
    <div class="math">\[ \text{PSI} = \sum_{\text{bins}} (a_i - e_i)\ln\frac{a_i}{e_i} \qquad (<0.1\ \text{stable},\ 0.1\text{–}0.25\ \text{investigate},\ >0.25\ \text{significant shift}) \]</div>
    <p><b>Retraining</b>: on a schedule (weekly), on a trigger (drift or a drop in performance), or online learning. Before swapping: an automatic comparison against the current model on the same recent test set.</p>
    <div class="note trap"><b>Feedback loops:</b> a recommendation model only shows what it already thinks is good, and only gets labels for those items. Over time it converges and narrows. Fixes: exploration (a small share of random recommendations), and logging the display probability for correction (inverse propensity).</div>
  </div>
  <div data-ex="psi"></div>

  <h2>Pipelines and orchestration</h2>
  <div class="concept">
    <p>Production training is a multi-step pipeline: fetch data → validation (Great Expectations) → features → training (sometimes hours on GPUs) → evaluation → comparison to the current model → registration → deployment. Every step can fail, and some are long and expensive.</p>
    <p>Tools: <b>Airflow</b> (scheduled DAGs, common for ETL), <b>Kubeflow / Vertex / SageMaker Pipelines</b>, <b>Dagster</b>, <b>Prefect</b>, and <b>Temporal</b> when you need real durability, smart retries, waiting for human approval and long-running processes (see the Temporal chapter).</p>
    <div class="note interview"><b>In the interview:</b> interviewers like the line "ML is first and foremost a data problem". Talk about data checks (schema, ranges, null rates) before training, just like you write tests for code.</div>
  </div>
  `,
  exercises: {
    batch: {
      title: "Batch inference: how long?",
      task: String.raw`<p>You need to compute recommendations for 36 million users every night. One worker processes 1,500 users per second. There are 8 workers. How many <b>minutes</b> will the job take?</p>`,
      answer: 50, tol: 0.01, placeholder: "minutes",
      solution: String.raw`<p>\(36{,}000{,}000 / (1{,}500\times8) = 3{,}000\) seconds = <b>50 minutes</b>. If the window is one hour, there isn't much slack for failures and a rerun. You need more workers, or to compute only for active users.</p>`,
    },
    psi: {
      title: "PSI",
      task: String.raw`<p>A binary feature: 50% / 50% in training. This week in production: 70% / 30%. What is the PSI? (Use ln.)</p>`,
      answer: 0.2 * Math.log(1.4) + 0.2 * Math.log(0.5 / 0.3), tol: 0.01,
      hint: String.raw`<p>\((0.7-0.5)\ln\frac{0.7}{0.5} + (0.3-0.5)\ln\frac{0.3}{0.5}\)</p>`,
      solution: String.raw`<p>\(0.2\ln1.4 + (-0.2)\ln0.6 = 0.067 + 0.102 \approx 0.17\). In the "investigate" range: check what changed (a data source? a product change? a pipeline bug?) and whether performance suffered.</p>`,
    },
  },
  quiz: [
    { q: "What is training-serving skew?",
      o: ["When the model is much slower in production than in training", "When there isn't enough training data for every segment", "When features in production are computed differently than in training", "When the learning rate in training is too high"], a: 2,
      why: "The common cause: two different implementations of the same feature. A feature store, or logging features at serving time, solves it." },
    { q: "What is the role of the online store in a feature store?",
      o: ["Serving fresh feature values quickly at prediction time", "Keeping the full history with timestamps for training", "Training models close to the data to save transfers", "Monitoring drift by comparing training and production"], a: 0,
      why: "Online = a fast key-value store (Redis/DynamoDB) with the latest value. Offline = full history for training and point-in-time joins." },
    { q: "You want to test a new model in production with no effect at all on users. Which pattern?",
      o: ["A canary on 1% of traffic", "Shadow deployment", "Blue-green with an instant switch", "An A/B test on a small group"], a: 1,
      why: "In shadow mode the model gets real traffic, but its predictions are only logged. Canary and A/B do affect some users." },
    { q: "Fraud tactics changed, so the same features now predict a different label. What is this called?",
      o: ["Data drift", "Label leakage", "Covariate shift", "Concept drift"], a: 3,
      why: "Concept drift = P(y|X) changed. Data drift / covariate shift = P(X) changed. You can only detect the former once you have labels." },
    { q: "Why measure p99 latency and not the mean?",
      o: ["The mean hides the tail, and most users run into it", "p99 is always lower than the mean, so it looks better", "A mean can't be computed over a stream of requests", "An SLA is always defined on the single slowest request"], a: 0,
      why: "A page that makes 50 calls hits the p99 with a probability of about 40%. The mean can be 20ms while the tail is 2 seconds." },
    { q: "What does dynamic batching in a model server do?",
      o: ["Trains the model on requests at serving time", "Automatically increases the batch size in training", "Groups requests that arrive close together into one GPU call", "Caches predictions per batch of requests"], a: 2,
      why: "GPUs are efficient on batches. Wait a few milliseconds to collect requests. The trade-off: throughput versus latency." },
  ],
  open: [
    { q: "The model in production started returning poor predictions. How do you investigate?",
      a: String.raw`<ol class="tight"><li><b>What changed?</b> A code or model deployment, a data pipeline change, a product change, seasonality. Compare against the timeline.</li>
      <li><b>System</b>: errors, timeouts, fallbacks that kicked in. Maybe the model isn't really running.</li>
      <li><b>Input</b>: features with nulls or defaults (did a feature service go down?), a schema or units change, drift versus the training distribution.</li>
      <li><b>Output</b>: the prediction distribution versus last week.</li>
      <li><b>Segments</b>: is it everywhere or only in one segment (country, platform, app version)?</li>
      <li><b>Fix</b>: roll back to the previous version if it's code; fix the pipeline; retrain on recent data if it's real drift. Then: an alert that would have caught it earlier.</li></ol>` },
    { q: "Batch or online inference for an online store's recommendation system?",
      a: String.raw`<p>Usually <b>hybrid</b>. A nightly batch computes candidates for each user (hundreds of items) and stores them in Redis: cheap, and you can run a heavy model.</p>
      <p>Online at request time: a light <b>ranking</b> of the candidates with fresh context (what the user saw this session, device, time of day), within a budget of tens of milliseconds.</p>
      <p>For new users (cold start): popular items by category or location, plus session features. Session features arrive from a stream (Kafka) into the online store.</p>` },
    { q: "How would you build CI/CD for models?",
      a: String.raw`<ul class="tight"><li><b>CI for code</b>: unit tests for feature transformations (that's where most bugs are), schema checks, lint, and a "smoke train" on a small sample.</li>
      <li><b>CT (continuous training)</b>: a pipeline that trains on a trigger, with data validation at the input.</li>
      <li><b>An evaluation gate</b>: the new model must beat the current one on a recent test set and on critical segments, and meet the latency and size limits.</li>
      <li><b>CD</b>: register in the registry → shadow → canary with automatic rollback → 100%.</li>
      <li>Version everything: code, data, configuration, model. Every prediction in production knows which model version produced it.</li></ul>` },
  ],
});
