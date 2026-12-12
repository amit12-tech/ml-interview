/* Chapter 10: Kafka */
G.chapter({
  id: "kafka",
  group: "sys",
  title: "Apache Kafka",
  sub: "Topics, partitions, offsets, consumer groups, replication, delivery semantics, ordering and compaction",
  main: true,
  intro: String.raw`Kafka is the "nervous system" of most large data systems: every event passes through it, and from there to services, the feature store, the warehouse and models. In an interview you are expected to understand not just "it's a queue", but how it keeps order, durability and scale, and where it doesn't guarantee what people assume.`,
  html: String.raw`
  <h2>What Kafka actually is</h2>
  <div class="concept">
    <p>Kafka is a <b>distributed commit log</b>: a sequence of messages that you only append to (append-only), stored on disk, replicated across servers, and each consumer reads it from its own <b>position</b>. Messages are <b>not deleted</b> when they are read; they are deleted according to a retention policy (for example 7 days).</p>
    <p>That gives you: many independent consumers on the same data (fan-out), a consumer that crashed resumes where it stopped, and you can "go back" and reprocess (replay), for example to compute new features over history.</p>
    <div class="note analogy"><b>From Full Stack:</b> think of an append-only table in a DB where each service keeps "the id I've read up to". Kafka is that, distributed, at millions of messages per second.</div>
  </div>

  <h2>The structure</h2>
  <figure class="diagram">
    <svg viewBox="0 0 720 230" role="img" aria-label="A topic with partitions and consumer groups">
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
    <figcaption>A topic is split into partitions. Each partition is a log with increasing offsets. Each consumer group reads <b>all</b> the messages, independently of other groups. Within a group, each partition belongs to exactly one consumer.</figcaption>
  </figure>

  <dl class="gloss">
    <dt>Broker</dt><dd>A Kafka server. A cluster = several brokers.</dd>
    <dt>Topic</dt><dd>A logical category of messages (payments, clicks).</dd>
    <dt>Partition</dt><dd>The unit of parallelism, ordering and replication. A topic is split into \(N\) partitions spread across brokers.</dd>
    <dt>Offset</dt><dd>The sequence number of a message <b>within a partition</b>. Not unique across the topic.</dd>
    <dt>Record</dt><dd>Key, value, headers, timestamp. The key determines the partition.</dd>
    <dt>Consumer group</dt><dd>A group of consumers that share the work. Each group keeps its own offsets.</dd>
    <dt>Retention</dt><dd>How long or how much to keep (for example 7 days), or compaction.</dd>
    <dt>KRaft</dt><dd>The internal metadata and consensus mechanism (Raft) that replaced ZooKeeper. Since Kafka 4.0, ZooKeeper is no longer supported.</dd>
  </dl>

  <h2>Producer</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Partitioning</b>: with a key ⇒ \(\text{hash}(\text{key}) \bmod N\) (murmur2). The same key always goes to the same partition, and that is what gives per-key ordering. Without a key ⇒ the sticky partitioner (fills a batch for one partition, then moves on).</li>
      <li><b>Batching</b>: <code>linger.ms</code> (how long to wait to fill a batch) and <code>batch.size</code>. With <b>compression</b> (lz4/zstd). The secret of the throughput.</li>
      <li><b>acks</b>: <code>0</code> doesn't wait (fast, may lose data); <code>1</code> only the leader wrote (lost if it fails before replicating); <code>all</code> every ISR replica wrote (durable). The default in Kafka 3+ is <code>all</code>.</li>
      <li><b>Idempotent producer</b> (<code>enable.idempotence=true</code>, the default since 3.0): each producer has an ID (PID) and each message a per-partition sequence number. The broker drops duplicates created by retries, and keeps order even with several requests in flight (up to 5).</li>
    </ul>
  </div>

  <h2>Replication and durability</h2>
  <div class="concept">
    <p>Each partition has a <b>leader</b> and followers (per <code>replication.factor</code>, usually 3). Writes and reads go through the leader; the followers copy from it.</p>
    <ul class="tight">
      <li><b>ISR</b> (in-sync replicas): the replicas that are sufficiently up to date. A follower that falls behind leaves the ISR.</li>
      <li><b><code>min.insync.replicas</code></b>: with <code>acks=all</code>, a write succeeds only if at least this many ISR replicas acknowledged it. The classic combination: <b>RF=3, min.insync=2, acks=all</b> ⇒ survives one broker failure without data loss and without rejecting writes.</li>
      <li><b>Unclean leader election</b>: may a leader be chosen from outside the ISR? Yes = availability at the cost of lost messages. The default: no.</li>
      <li>Consumers only see messages up to the <b>high watermark</b>: what has already been replicated to the whole ISR.</li>
    </ul>
  </div>
  <div data-ex="isr"></div>

  <h2>Consumers and consumer groups</h2>
  <div class="concept">
    <ul class="tight">
      <li>Within a group, <b>each partition is assigned to exactly one consumer</b>. So the number of partitions is the group's <b>parallelism ceiling</b>: 6 partitions and 10 consumers ⇒ 4 idle consumers.</li>
      <li>One consumer can read from several partitions.</li>
      <li><b>Rebalance</b>: when a consumer joins, leaves or misses its heartbeat (or <code>max.poll.interval.ms</code> passes because processing is slow), the partitions are reassigned. In the old (eager) protocol the whole group stops. <b>Cooperative incremental</b> moves only what needs to move, and <b>static membership</b> (<code>group.instance.id</code>) avoids a rebalance on a short restart. Kafka 4 brings a new protocol (KIP-848) managed on the broker side.</li>
      <li><b>Offsets</b> are stored in an internal topic, <code>__consumer_offsets</code>. A commit says "I've processed up to here".</li>
      <li><b>Consumer lag</b> = the last offset in the partition minus the offset the group committed. <b>The most important metric to monitor</b>. Growing lag ⇒ the consumers can't keep up.</li>
    </ul>
  </div>
  <div data-widget="kgroups"></div>

  <h2>Delivery semantics</h2>
  <div class="concept">
    <div class="table-wrap"><table>
      <thead><tr><th>Semantics</th><th>How you get it</th><th>The risk</th></tr></thead>
      <tbody>
        <tr><td><b>At-most-once</b></td><td>Commit before processing</td><td>A crash after the commit and before processing ⇒ the message is lost</td></tr>
        <tr><td><b>At-least-once</b></td><td>Process, then commit (the common case)</td><td>A crash after processing and before the commit ⇒ duplicate processing. So processing must be <b>idempotent</b></td></tr>
        <tr><td><b>Exactly-once</b></td><td>Idempotent producer + <b>transactions</b> + a consumer with <code>isolation.level=read_committed</code></td><td>Guaranteed only <b>within Kafka</b> (read-process-write between topics, as in Kafka Streams)</td></tr>
      </tbody>
    </table></div>
    <div class="note trap"><b>Trap:</b> "Kafka gives exactly-once" is true only when both the input and the output are in Kafka. As soon as the consumer writes to an external DB, sends an email or calls an API, you are back to at-least-once and need dedup: an upsert by key, a "processed messages" table in the same transaction, or storing the offset in the DB together with the result.</div>
  </div>

  <h2>Ordering</h2>
  <div class="concept">
    <ul class="tight">
      <li>Kafka guarantees order <b>only within a partition</b>. There is no global order in a topic with several partitions.</li>
      <li>Need all events for the same entity (order, user, account) processed in order? ⇒ <b>key = entity id</b>.</li>
      <li>True global order ⇒ a single partition, meaning no parallelism. You almost never really need it.</li>
      <li>Adding partitions <b>changes</b> the key → partition mapping, and breaks ordering for existing keys during the transition. So plan the number of partitions with headroom up front. (And you can't reduce the number of partitions.)</li>
      <li>A consumer-side retry (sending a failed message to a retry topic) also breaks order for that key. If order is critical, you have to block the key until the problem is resolved.</li>
    </ul>
  </div>

  <h2>Retention and log compaction</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Delete</b> (the default): old segments are deleted by time (<code>retention.ms</code>) or size.</li>
      <li><b>Compact</b>: keep at least <b>the latest value for each key</b>. A message with value=null (a <b>tombstone</b>) deletes a key. Suits a changelog: "the current state of each user". This is how Kafka Streams restores state, and <code>__consumer_offsets</code> itself is compacted.</li>
      <li><b>Tiered storage</b>: old segments move to S3. Long retention, cheaply; useful for replaying history for training.</li>
    </ul>
  </div>
  <div data-ex="storage"></div>

  <h2>Why Kafka is fast</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Sequential writes and reads</b> to disk (append-only). Sequential disk access is very fast, even on HDDs.</li>
      <li>The operating system's <b>page cache</b> instead of a cache inside the JVM. "Hot" consumers read from memory.</li>
      <li><b>Zero-copy</b> (<code>sendfile</code>): from disk to the network without copying into application memory.</li>
      <li><b>Batching and compression</b> end to end: the broker doesn't unpack the batch.</li>
      <li><b>Partitions</b>: natural horizontal scale across brokers.</li>
    </ul>
  </div>
  <div data-ex="parts"></div>

  <h2>The ecosystem</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Schema Registry</b> (Avro / Protobuf / JSON Schema): a contract per topic, with a <b>compatibility</b> check (backward / forward / full) before a schema changes. Stops a producer from breaking every consumer.</li>
      <li><b>Kafka Connect</b>: ready-made connectors to/from DBs, S3, Elasticsearch, warehouses. <b>Debezium</b> for CDC: every change in Postgres becomes an event.</li>
      <li><b>Stream processing</b>: Kafka Streams (a JVM library), <b>Flink</b> (the standard for complex stateful computations and time windows), Spark Structured Streaming.</li>
      <li><b>DLQ</b> (dead letter queue): a message that fails over and over (a poison pill) moves to a separate topic, so it doesn't block the partition.</li>
    </ul>
  </div>

  <div class="table-wrap"><table>
    <thead><tr><th></th><th>Kafka</th><th>RabbitMQ</th><th>SQS</th></tr></thead>
    <tbody>
      <tr><td><b>Model</b></td><td>A persistent log, consumers pull by offset</td><td>A message broker, push, flexible routing</td><td>A managed queue</td></tr>
      <tr><td><b>After consumption</b></td><td>The message stays</td><td>Deleted after ack</td><td>Deleted after delete</td></tr>
      <tr><td><b>Replay</b></td><td>✅</td><td>❌ (except streams)</td><td>❌</td></tr>
      <tr><td><b>Throughput</b></td><td>Millions/sec</td><td>Tens of thousands</td><td>High, managed</td></tr>
      <tr><td><b>Suited to</b></td><td>Event streaming, fan-out, pipelines, CDC</td><td>Task queues, complex routing, priority</td><td>A simple work queue on AWS</td></tr>
    </tbody>
  </table></div>

  <h2>Kafka in ML</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Event logging for training</b>: every impression, click and purchase goes into Kafka and from there to the data lake. The labels for the next model.</li>
      <li><b>Real-time features</b>: Flink computes "number of transactions in the last 10 minutes per card" and updates the online feature store.</li>
      <li><b>Streaming inference</b>: a consumer that runs a model on each event and publishes a prediction to another topic. (A consumer group = natural horizontal scale.)</li>
      <li><b>Prediction logging</b>: every prediction + its features + the model version, to a topic. The basis for drift monitoring, for joining with labels that arrive late, and for training without skew.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> "The inference consumer's lag is growing. What do you do?" Check whether it's load (the producers' rate went up) or a slowdown (the model or an external dependency got slower); add consumers up to the number of partitions; batch inference inside the consumer; check for a hot partition (an unbalanced key); and if you need more parallelism, increase partitions, carefully with ordering.</div>
  </div>
  `,
  exercises: {
    isr: {
      title: "How many brokers can fail?",
      task: String.raw`<p>A topic with <code>replication.factor=3</code>, <code>min.insync.replicas=2</code>, and a producer with <code>acks=all</code>. How many replicas of a partition can be down while the partition still accepts writes?</p>`,
      answer: 1, tol: 0, placeholder: "number",
      solution: String.raw`<p>At least 2 must be in the ISR. Out of 3, one can fail. If two fail, writes are rejected (<code>NotEnoughReplicas</code>), but reads still work. That is choosing consistency over availability. With <code>min.insync.replicas=1</code> we would keep writing, at the risk of loss.</p>`,
    },
    storage: {
      title: "How much disk do you need?",
      task: String.raw`<p>10,000 messages per second, 1KB each, 7 days of retention, replication factor 3. About how many <b>TB</b> (1TB = \(10^{12}\) bytes)?</p>`,
      answer: 10000 * 1000 * 7 * 86400 * 3 / 1e12, tol: 0.03, placeholder: "TB",
      solution: String.raw`<p>\(10^4 \times 10^3 \times 604{,}800 \times 3 \approx 1.81\times10^{13}\) bytes ≈ <b>18 TB</b> (before compression, which usually cuts it by 3–5×). It is spread across all the brokers.</p>`,
    },
    parts: {
      title: "How many partitions?",
      task: String.raw`<p>Target: 300 MB/s. A producer reaches 50 MB/s per partition, and a consumer (including the model processing) only 15 MB/s per partition. What is the minimum number of partitions?</p>`,
      answer: 20, tol: 0, placeholder: "number",
      hint: String.raw`<p>Both producers and consumers have to meet the target. Which one is the bottleneck?</p>`,
      solution: String.raw`<p>\(\max(300/50,\ 300/15) = \max(6, 20) = 20\). The consumer decides. In practice you add headroom for growth (say 30–40), because increasing later breaks the key mapping. But not thousands: each partition costs file handles, memory and recovery time.</p>`,
    },
  },
  quiz: [
    { q: "A topic with 6 partitions and a consumer group with 8 consumers. What happens?",
      o: ["All the consumers share the work equally", "2 consumers stay idle", "Kafka adds 2 partitions automatically", "There is an error"], a: 1,
      why: "Within a group, a partition belongs to one consumer. The number of partitions is the parallelism ceiling. The extra consumers are a hot standby." },
    { q: "How do you ensure all events of the same order are processed in order?",
      o: ["Define a topic with a single partition", "Use acks=all", "Use order_id as the message key", "Enable log compaction"], a: 2,
      why: "Same key ⇒ same partition ⇒ order is preserved. A single partition also works, but it kills parallelism." },
    { q: "A consumer processes a message, writes to the DB, and crashes before committing the offset. What happens?",
      o: ["The message is lost because it was already read", "Kafka detects the crash and undoes the DB write", "The message is processed again, so the write must be idempotent", "Nothing, the offset is saved automatically on read"], a: 2,
      why: "This is at-least-once. After a rebalance the next consumer starts from the last committed offset. An upsert by message ID handles the duplicates." },
    { q: "What is the role of min.insync.replicas together with acks=all?",
      o: ["Sets the maximum number of consumers in each group", "Sets how many replicas must acknowledge a write for it to succeed", "Sets how long messages are kept before deletion", "Sets how many partitions each topic is split into"], a: 1,
      why: "Without min.insync, acks=all with an ISR of one replica is equivalent to acks=1. The RF=3/min=2 combination is the standard." },
    { q: "What does log compaction keep?",
      o: ["Only the messages from the last week", "Messages compressed with gzip", "All messages forever", "At least the latest value for each key"], a: 3,
      why: "It suits a state changelog: the current value of each entity. A tombstone (value=null) deletes a key." },
    { q: "When does Kafka really give exactly-once?",
      o: ["Always, since it's the default since Kafka 3", "In read-process-write between topics in a transaction, with read_committed", "When using acks=all and min.insync.replicas=2", "When there's a single partition, since order is then guaranteed"], a: 1,
      why: "EOS covers read-process-write within Kafka. Writing to an external system requires dedup or idempotency on its side." },
    { q: "Consumer lag keeps growing. What does it mean?",
      o: ["The consumers can't keep up with the incoming messages", "There are too many partitions per consumer in the group", "Retention is too short and is deleting messages", "The producers are failing and resending the same messages"], a: 0,
      why: "Lag = how many messages are waiting. If it rises, you need faster processing or more consumers (up to the number of partitions). And if it exceeds retention, messages will be deleted before they're processed." },
  ],
  open: [
    { q: "Explain how Kafka provides durability and availability.",
      a: String.raw`<p>Each partition is replicated to RF brokers (usually 3), in different racks or AZs. Writes go to the leader, and the followers copy. The ISR is the set of up-to-date replicas.</p>
      <p>With <code>acks=all</code> and <code>min.insync.replicas=2</code>, a message is acknowledged only after at least 2 replicas have written it, so a broker failure doesn't lose it. When the leader fails, the controller (KRaft) picks a new leader from the ISR, and clients refresh their metadata and switch to it.</p>
      <p>The trade-off: if the ISR shrinks below min.insync, writes are rejected (consistency first). Unclean leader election allows availability at the price of lost messages.</p>` },
    { q: "Design a pipeline that takes the site's clickstream and updates a 'clicks in the last 5 minutes' feature for a recommendation model.",
      a: String.raw`<ol class="tight"><li>The frontend/backend sends events to a <code>clicks</code> topic, with <b>key = user_id</b> (ordering and grouping per user), and a schema in the Schema Registry.</li>
      <li><b>Flink</b> (or Kafka Streams) reads, runs a 5-minute sliding/hopping window by <b>event time</b> with watermarks (events arrive late), and keeps state per user_id.</li>
      <li>The result is written to the <b>online feature store</b> (Redis) with a TTL, and in parallel to a topic that lands in the offline store for training (point-in-time).</li>
      <li><b>Reliability</b>: Flink checkpoints, at-least-once + an idempotent write (set, not increment) to Redis.</li>
      <li><b>Monitoring</b>: consumer lag, feature freshness (the age of the value at read time), and the event rate.</li></ol>` },
    { q: "When would you choose Kafka and when a plain queue like RabbitMQ or SQS?",
      a: String.raw`<p><b>Kafka</b>: when the data is an <b>event stream</b> that several systems need (fan-out), when you need replay or history, very high throughput, per-key ordering, or integration with stream processing and CDC.</p>
      <p><b>A queue</b>: when the message is a <b>task</b> to be done once by any worker: an ack per message, per-message retries and DLQ, priority, delayed messages, with no need for ordering or replay. Simpler to operate.</p>
      <p>And if the task is a multi-step process with state, waits and compensations, neither is enough on its own: that is the place for a workflow engine like Temporal.</p>` },
  ],
});

/* ---------- widget: partitions vs consumers ---------- */
G.widget("kgroups", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Partitions, consumers and lag</h3>
    <div class="sub">Each consumer processes up to 100 messages per second. Messages are split evenly across partitions. Change the numbers and see who works, who sits idle, and whether the lag grows.</div>
    <div class="ctrl">
      <label>Partitions <input type="range" min="1" max="12" step="1" value="6"><output></output></label>
      <label>Consumers in the group <input type="range" min="1" max="12" step="1" value="4"><output></output></label>
      <label>Incoming rate (msg/s) <input type="range" min="50" max="1200" step="50" value="350"><output></output></label>
    </div>
    <svg viewBox="0 0 400 200" role="img" aria-label="Assignment of partitions to consumers"></svg>
    <div class="stats">
      <div class="stat"><b data-s="idle"></b><small>Idle consumers</small></div>
      <div class="stat"><b data-s="thr"></b><small>Processing rate (msg/s)</small></div>
      <div class="stat"><b data-s="lag"></b><small>Change in lag per second</small></div>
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
    if (growth > 0.5 && C < P) msg = "📈 The lag is growing. Adding consumers will help (up to " + P + ", the number of partitions).";
    else if (growth > 0.5) msg = "📈 The lag is growing, and there is already a consumer per partition. More consumers won't help: you need more partitions, or faster processing (batching, a lighter model).";
    else if (idle > 0) msg = `😴 ${idle} consumer${idle > 1 ? "s" : ""} got no partition. They wait as a standby in case of a failure.`;
    else if (P % C !== 0) msg = "⚖️ The split is uneven: some consumers have an extra partition. It's better when the number of partitions divides by the number of consumers.";
    else msg = "✅ Stable: the consumers keep up and the load is balanced.";
    q("msg").textContent = msg;
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
