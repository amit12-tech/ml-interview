/* Chapter 9: Backend systems at scale */
G.chapter({
  id: "backend",
  group: "sys",
  title: "Backend Systems at Scale",
  sub: "Scaling, load balancing, caching, replication, sharding, CAP, idempotency, resilience and observability",
  main: true,
  intro: String.raw`As a Full Stack developer you already know REST, databases and caches. Here we move from "an application that works" to "a system that works with 1,000× the traffic, while servers fail in the middle". These are the concepts and trade-offs that come up in every system design interview.`,
  html: String.raw`
  <h2>Back-of-the-envelope estimates</h2>
  <div class="concept">
    <p>Every system design interview starts with order-of-magnitude estimates. Numbers worth remembering:</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Operation</th><th>Approximate time</th></tr></thead>
      <tbody>
        <tr><td>RAM access</td><td>100 ns</td></tr>
        <tr><td>Read 1MB sequentially from RAM</td><td>~10–50 µs</td></tr>
        <tr><td>Random read from SSD</td><td>~100 µs</td></tr>
        <tr><td>Round trip within a data center</td><td>~0.5 ms</td></tr>
        <tr><td>Redis GET over the network</td><td>~1 ms</td></tr>
        <tr><td>Simple indexed query in Postgres</td><td>1–10 ms</td></tr>
        <tr><td>Intercontinental round trip</td><td>~150 ms</td></tr>
      </tbody>
    </table></div>
    <p>A day = 86,400 seconds ≈ \(10^5\). So 1M requests a day ≈ 12 QPS on average. The peak is usually 2–5× the average.</p>
  </div>
  <div data-ex="qps"></div>

  <h2>Scaling</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Vertical</b> (scale up): a stronger machine. Simple, but it has a ceiling, and it is a single point of failure.</li>
      <li><b>Horizontal</b> (scale out): more machines. It requires the service to be <b>stateless</b>: the session in Redis or in a JWT, files in S3, not in local memory or disk. Then any request can reach any instance, and autoscaling just adds pods.</li>
      <li>The state always lives somewhere: in the DB, in the cache, in Kafka. That is where scaling is really hard.</li>
    </ul>
  </div>

  <h2>Load balancing</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>L4</b> (TCP): fast, doesn't see the content. <b>L7</b> (HTTP): routing by path/header, TLS termination, retries. (NGINX, Envoy, ALB.)</li>
      <li>Algorithms: round robin, <b>least connections</b> (good when requests vary in length, like inference), weighted, <b>consistent hashing</b> (when you want the same user/key to reach the same server, for example for a local cache).</li>
      <li><b>Health checks</b>: liveness (is the process alive?) versus readiness (is it ready for traffic? e.g. has the model loaded yet). A model that takes 40 seconds to load without a readiness probe = errors on every deploy.</li>
    </ul>
  </div>

  <h2>Caching</h2>
  <div class="concept">
    <div class="table-wrap"><table>
      <thead><tr><th>Strategy</th><th>How</th><th>When</th></tr></thead>
      <tbody>
        <tr><td><b>Cache-aside</b> (lazy)</td><td>The app reads from the cache; on a miss it reads from the DB and writes to the cache</td><td>The default. Only what's needed gets in</td></tr>
        <tr><td><b>Write-through</b></td><td>Every write goes to the cache and the DB together</td><td>The cache is always fresh, writes are slower</td></tr>
        <tr><td><b>Write-back</b></td><td>Write to the cache, and the DB is updated later</td><td>Fast writes, risk of data loss</td></tr>
      </tbody>
    </table></div>
    <ul class="tight">
      <li><b>Invalidation</b>: "one of the two hard things in computer science". A TTL as a safety net, and explicit deletion on update (delete, not update, so a race can't write a stale value).</li>
      <li><b>Eviction</b>: LRU, LFU.</li>
      <li><b>Cache stampede</b> (thundering herd): a popular key expires and thousands of requests hit the DB at once. Fixes: a lock / request coalescing (only one request recomputes), a TTL with jitter, early refresh in the background.</li>
      <li><b>In ML</b>: caching embeddings, predictions for identical inputs, and features. For LLMs: prompt caching and a semantic cache.</li>
    </ul>
  </div>
  <div data-ex="cache"></div>

  <h2>Databases at scale</h2>
  <div class="concept">
    <h3>Replication</h3>
    <p><b>Leader-follower</b>: all writes go to the leader, reads are spread across read replicas. <b>Replication lag</b>: a user writes and immediately reads from a replica that hasn't caught up ⇒ "my comment disappeared". The fix: <b>read-your-writes</b>: read from the leader for a short time after a write, or by version. Sync replication = consistency but latency; async = fast but risk of loss on failover.</p>
    <h3>Sharding (partitioning)</h3>
    <p>Split the data across several databases by a <b>shard key</b>.</p>
    <ul class="tight">
      <li><b>Hash</b>: even spread; range queries are hard.</li>
      <li><b>Range</b>: ranges (by date, alphabetically); range queries are easy, but there is a risk of a hot shard (all of today's writes go to the same shard).</li>
      <li><b>Consistent hashing</b>: when you add a server, only about \(1/N\) of the keys move, not almost all of them. (See the simulation.)</li>
      <li><b>Hot keys</b>: a celebrity with 100M followers. Fixes: caching, splitting the key (key#1..key#10), special handling.</li>
      <li>The big downside: joins and transactions across shards become very hard. So you pick a shard key that keeps most queries inside one shard (for example tenant_id).</li>
    </ul>
  </div>
  <div data-widget="hashring"></div>

  <div class="concept">
    <h3>SQL vs NoSQL</h3>
    <ul class="tight">
      <li><b>Relational</b> (Postgres, MySQL): schema, joins, ACID transactions. A good default. It scales further than people think, with replicas and partitioning.</li>
      <li><b>Key-value</b> (Redis, DynamoDB): access by key, low latency, horizontal scale. The online feature store.</li>
      <li><b>Wide-column</b> (Cassandra, Bigtable): massive writes, time series, events.</li>
      <li><b>Document</b> (MongoDB): flexible JSON.</li>
      <li><b>Analytics / columnar</b> (BigQuery, Snowflake, ClickHouse, Parquet): scans and aggregations over billions of rows. Offline features and training.</li>
      <li><b>Vector</b> (pgvector, Milvus, Qdrant): similarity search over embeddings.</li>
    </ul>
  </div>

  <h2>CAP and consistency</h2>
  <div class="concept">
    <p><b>CAP</b>: when there is a network <b>P</b>artition (and there will be), you must choose between <b>C</b>onsistency (refuse to answer rather than return stale data) and <b>A</b>vailability (answer, perhaps with stale data). <b>PACELC</b> completes it: <b>E</b>lse, in normal operation, the choice is between <b>L</b>atency and <b>C</b>onsistency.</p>
    <ul class="tight">
      <li><b>Strong / linearizable</b>: every read sees the latest write. Banking, inventory, locks.</li>
      <li><b>Eventual</b>: everyone converges eventually. Likes, views, feeds.</li>
      <li><b>Quorum</b>: with \(N\) replicas, if \(R + W > N\) every read overlaps the latest write.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> don't say "I choose AP". Say which part of the system: "Account balance: CP. View counter: AP with eventual consistency."</div>
  </div>

  <h2>Asynchronous work</h2>
  <div class="concept">
    <p>Not everything has to happen inside the request. Sending an email, processing a video, training a model, scoring a batch: put it on a queue and immediately return <code>202 Accepted</code>.</p>
    <ul class="tight">
      <li><b>Queue</b> (RabbitMQ, SQS): each message is consumed by one worker and deleted. Distributing work.</li>
      <li><b>Log / pub-sub</b> (Kafka): messages are retained, many independent consumers each read at their own pace, and you can "go back in time". (See the Kafka chapter.)</li>
      <li><b>Workflow engine</b> (Temporal): when there is a multi-step process with state, retries, waits and compensation. (See the Temporal chapter.)</li>
      <li><b>Backpressure</b>: what happens when consumers can't keep up? The queue grows and latency rises. You need to monitor lag and throttle/slow the producers or add consumers.</li>
    </ul>
  </div>

  <h2>Resilience: when things fail</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Timeouts</b> on every network call. Without a timeout, one slow service "captures" all your threads.</li>
      <li><b>Retries with exponential backoff + jitter</b>: 100ms, 200ms, 400ms… with randomness, so a thousand clients don't retry in the same millisecond. Only on transient errors (5xx, timeout), not on 400.</li>
      <li><b>Idempotency</b>: a retry is only safe if the operation is idempotent. The client sends an <code>Idempotency-Key</code>; the server stores the result by key and returns it on a repeated request, instead of charging twice. <code>PUT</code> and <code>DELETE</code> are idempotent by nature, <code>POST</code> is not.</li>
      <li><b>Circuit breaker</b>: after X failures, stop calling the service for a while and return a fallback immediately. Prevents cascading failure.</li>
      <li><b>Bulkhead</b>: separate pools for different dependencies, so one slow dependency can't drain all resources.</li>
      <li><b>Rate limiting</b>: a <b>token bucket</b> (buckets refill at a fixed rate, each request takes a token, bursts are allowed), a sliding window. In the API server, at the gateway, and per client. Return <code>429</code>.</li>
      <li><b>Graceful degradation</b>: if the recommendation service is down, show "popular". The product keeps working.</li>
    </ul>
    <div class="note trap"><b>Retry storm:</b> service A does 3 retries to B, which does 3 to C ⇒ C gets 9× the traffic exactly when it is weak. Limit retries to one layer or use a retry budget.</div>
  </div>

  <h2>Distributed transactions</h2>
  <div class="concept">
    <p>When an order requires charging a card (payments service), reserving stock (inventory service) and scheduling delivery, there is no single DB transaction that wraps it all.</p>
    <ul class="tight">
      <li><b>2PC</b> (two-phase commit): a coordinator asks everyone "ready?" and then "commit". Consistent, but blocking and fragile. Almost never used between microservices.</li>
      <li><b>Saga</b>: a sequence of local transactions, and each step has a <b>compensating action</b>: if delivery fails ⇒ release the stock ⇒ refund the money. Choreography (each service reacts to events) or orchestration (a central orchestrator, e.g. Temporal).</li>
      <li><b>Transactional outbox</b>: the problem: write to the DB and publish to Kafka "atomically". The solution: write the event to an outbox table <b>in the same transaction</b>, and a separate process (or CDC like Debezium) publishes it to Kafka.</li>
    </ul>
  </div>

  <h2>Observability</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Metrics</b> (Prometheus + Grafana): numbers over time. RED for services: Rate, Errors, Duration. USE for resources: Utilization, Saturation, Errors.</li>
      <li><b>Logs</b>: structured (JSON) with a request_id.</li>
      <li><b>Traces</b> (OpenTelemetry, Jaeger): the path of one request through all the services. Shows where the time went.</li>
      <li><b>SLI</b> (what you measure: % of requests under 200ms), <b>SLO</b> (the target: 99.9%), <b>SLA</b> (the contract with the customer, with a penalty). The <b>error budget</b> = the 0.1% you're allowed to "spend" on deploys and experiments.</li>
    </ul>
  </div>
  <div data-ex="sla"></div>

  <h2>A framework for the system design interview</h2>
  <div class="concept">
    <ol class="tight">
      <li><b>Requirements</b> (5 min): functional; and non-functional: scale, latency, availability, consistency. Ask, don't assume.</li>
      <li><b>Estimates</b>: QPS, storage, bandwidth.</li>
      <li><b>API and data model</b>.</li>
      <li><b>High-level design</b>: boxes and arrows, the end-to-end flow.</li>
      <li><b>Deep dive</b>: the main bottleneck. Sharding, caching, queues.</li>
      <li><b>Failures and trade-offs</b>: what happens when each component fails? What would you change at 10× the traffic?</li>
    </ol>
    <div class="note interview"><b>In the interview:</b> think out loud, justify every choice with a trade-off ("I chose Cassandra because writes are 100× reads and I'm willing to give up joins"), and don't jump to a technology before you understand the requirements.</div>
  </div>
  `,
  exercises: {
    qps: {
      title: "Computing QPS",
      task: String.raw`<p>A service has 5 million daily active users, and each makes 40 API calls a day on average. What is the <b>average</b> QPS? (Assume 86,400 seconds a day.)</p>`,
      answer: 5e6 * 40 / 86400, tol: 0.02, placeholder: "QPS",
      solution: String.raw`<p>\(5\times10^6 \times 40 / 86{,}400 \approx 2{,}315\) QPS. With a 3× peak: about 7,000 QPS. If each call runs a 20ms model on CPU, you need about \(7000\times0.02 = 140\) cores at peak, before any safety margin.</p>`,
    },
    cache: {
      title: "Average latency with a cache",
      task: String.raw`<p>A 90% hit rate. A cache read: 1ms. On a miss: read the cache (1ms), then the DB (20ms). What is the average latency in ms?</p>`,
      answer: 3, tol: 0.01, placeholder: "ms",
      solution: String.raw`<p>\(0.9\times1 + 0.1\times(1+20) = 0.9 + 2.1 = 3\)ms. If the hit rate drops to 80%: 5ms, almost double. And the DB gets twice the load. That is why a drop in hit rate is an important alert.</p>`,
    },
    sla: {
      title: "Error budget",
      task: String.raw`<p>An SLO of 99.9% availability. How many <b>minutes</b> of downtime are allowed in a 30-day month?</p>`,
      answer: 43.2, tol: 0.01, placeholder: "minutes",
      solution: String.raw`<p>\(30\times24\times60\times0.001 = 43.2\) minutes. At 99.99% it is already 4.3 minutes, so every deploy has to have zero downtime. And note: two services in a chain, each at 99.9%, together give only about 99.8%.</p>`,
    },
  },
  quiz: [
    { q: "Why does a service need to be stateless to scale horizontally?",
      o: ["So any instance can handle any request, and instances can be added", "Because a stateless service is always faster than a stateful one", "Because otherwise it can't sit behind a load balancer", "To save memory when there are many instances"], a: 0,
      why: "If the session lives in a particular instance's memory, the user is tied to it. When it fails or instances are added, the state is lost or unbalanced." },
    { q: "A popular cache key expires, and 10,000 requests hit the DB at once. What is it called and what do you do?",
      o: ["Cache stampede; request coalescing and a TTL with jitter", "Replication lag; read from the leader during the spike", "Hot shard; add another shard and rebalance", "Split brain; add a quorum to the cache cluster"], a: 0,
      why: "A thundering herd on the cache. Let one request recompute while the rest wait for its result, and spread out the expiry times." },
    { q: "A user updated their profile, refreshed the page, and sees the old value. What is the likely cause?",
      o: ["The load balancer sent the update to an instance with old code", "Replication lag: the read hit a replica that hadn't caught up", "The DB discarded the write because of a silent rollback", "A CORS problem that blocked the update request"], a: 1,
      why: "Async replication. The fix: read-your-writes: read from the leader for a short time after the same user writes." },
    { q: "Why add jitter to exponential backoff?",
      o: ["So retries reach the server faster", "So clients that failed together don't retry at the same moment", "To get around the server's rate limiting", "To preserve message order between retries"], a: 1,
      why: "Without jitter, every client that failed at second X retries together at X+1, X+3… and knocks the service over again in waves." },
    { q: "You need to save an order in the DB and publish an event to Kafka, never ending up with just one of them. Which pattern?",
      o: ["Write to the DB then to Kafka, with a rollback in the catch", "2PC between Postgres and Kafka with a coordinator", "Transactional outbox: the event is written to a table in the same transaction", "Write to both in parallel and check both succeeded"], a: 2,
      why: "Any ordering of two separate writes can fail in the middle. The outbox turns it into one local transaction, and publishing is at-least-once." },
    { q: "According to CAP, what must a system choose during a network partition?",
      o: ["Between consistency and availability", "Between latency and throughput", "Between SQL and NoSQL", "Between partition tolerance and availability"], a: 0,
      why: "Partitions are a fact, not a choice. The question is whether to answer with possibly stale data (A) or refuse (C)." },
    { q: "Why is deleting from the cache better than updating the cache when writing to the DB?",
      o: ["Because deleting in Redis is faster than updating", "There is no difference, the two approaches are equivalent", "To evict values that aren't being read", "Because concurrent updates can leave a stale value in the cache"], a: 3,
      why: "Updating has a race: A writes 1, B writes 2, B updates the cache to 2, A updates the cache to 1. The DB says 2 and the cache says 1, until the TTL." },
  ],
  open: [
    { q: "Design a service that returns an ML model's prediction for 10,000 requests per second with a p99 of 50ms.",
      a: String.raw`<ol class="tight"><li><b>Clarify</b>: model size, CPU or GPU, features: do they arrive with the request or need to be fetched, and how much does the result depend on context (can you cache?).</li>
      <li><b>Architecture</b>: LB (least-connections) → a stateless inference service on Kubernetes with HPA on CPU/QPS → an online feature store (Redis) → a model server with dynamic batching if on GPU.</li>
      <li><b>Latency</b>: a budget per stage; fetch features in parallel (batch get); load the model at startup; a readiness probe; quantization/ONNX; a cache for predictions on repeated inputs.</li>
      <li><b>Capacity</b>: if one instance handles 500 RPS at a healthy p99, you need about 20 instances + 30–50% headroom, across several AZs.</li>
      <li><b>Resilience</b>: a timeout on feature fetching with defaults, a fallback (a simple model/rule) if the model doesn't answer, a circuit breaker, rate limiting.</li>
      <li><b>Operations</b>: canaries for model versions, RED metrics + drift, logging features and predictions (async, via Kafka) for the next training run.</li></ol>` },
    { q: "What is idempotency, and how do you implement it in a payments API?",
      a: String.raw`<p>An idempotent operation: doing it twice is the same as doing it once. Essential because on a network there is no "exactly once": a client that got a timeout doesn't know whether the request went through, and sends it again.</p>
      <p><b>Implementation:</b> the client generates an <code>Idempotency-Key</code> (a UUID) per logical operation and sends it on every retry. The server, in a transaction: if the key exists, return the stored response; if not, execute, store the result + key (unique constraint) and return. Handle a concurrent request with the same key (a lock or an "in progress" status), and give keys a TTL.</p>
      <p>The same principle applies to Kafka consumers and to Temporal activities: dedup by the unique ID of the message/operation.</p>` },
    { q: "The DB is the bottleneck. What are the steps, in order?",
      a: String.raw`<ol class="tight"><li><b>Measure</b>: which queries (pg_stat_statements), reads or writes, CPU, IO or locks.</li>
      <li><b>Queries and indexes</b>: EXPLAIN, missing indexes, N+1 queries, proper pagination. The cheapest and most effective.</li>
      <li><b>Connection pooling</b> (PgBouncer).</li>
      <li><b>Caching</b> for hot reads.</li>
      <li><b>Read replicas</b> if read load dominates.</li>
      <li><b>Vertical scaling</b>: sometimes the cheapest option.</li>
      <li><b>Separating workloads</b>: analytics to a warehouse; massive writes through a queue.</li>
      <li><b>Sharding</b>: only when there is no other choice, with a carefully chosen shard key.</li></ol>` },
  ],
});

/* ---------- widget: modulo vs consistent hashing ---------- */
G.widget("hashring", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Consistent hashing vs modulo</h3>
    <div class="sub">2,000 keys spread over servers. Press "Add server" and see how many keys have to move to a different server under each method. With modulo, \(\text{hash}(k) \bmod N\), almost everything moves.</div>
    <svg viewBox="0 0 400 200" role="img" aria-label="A hash ring"></svg>
    <div class="ctrl">
      <label>Servers <span class="val" data-s="n"></span></label>
      <label>Virtual nodes per server <input type="range" min="1" max="100" step="1" value="50"><output></output></label>
      <span class="btn-row start" style="flex:1 1 auto">
        <button type="button" class="btn primary small" data-a="add">+ Add server</button>
        <button type="button" class="btn ghost small" data-a="rm">− Remove server</button>
      </span>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="mod"></b><small>Moved with modulo</small></div>
      <div class="stat"><b data-s="ch"></b><small>Moved with consistent hashing</small></div>
      <div class="stat"><b data-s="ideal"></b><small>The theoretical minimum \(1/N\)</small></div>
      <div class="stat"><b data-s="bal"></b><small>Load on the busiest server (vs average)</small></div>
    </div>`;
  const svg = el.querySelector("svg");
  const vIn = el.querySelector("input");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const COLS = ["var(--accent)", "var(--warm)", "var(--ok)", "var(--bad)", "var(--cool)", "var(--ink-soft)", "#9b59b6", "#16a085", "#d35400", "#7f8c8d"];
  const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; };
  const keys = Array.from({ length: 2000 }, (_, i) => h32("key-" + i));
  let N = 4;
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
    g += `<text x="300" y="196" class="d-small" text-anchor="middle">keys per server</text>`;
    svg.innerHTML = g;
  }
  el.querySelector('[data-a="add"]').addEventListener("click", () => { if (N >= 10) return; const before = Object.assign(compute(N), { n: N }); N++; draw(before); });
  el.querySelector('[data-a="rm"]').addEventListener("click", () => { if (N <= 2) return; const before = Object.assign(compute(N), { n: N }); N--; draw(before); });
  vIn.addEventListener("input", () => draw(null));
  draw(null);
});
