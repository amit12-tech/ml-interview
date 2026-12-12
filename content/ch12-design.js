/* Chapter 12: ML system design + interview wrap-up */
G.chapter({
  id: "design",
  group: "final",
  title: "ML System Design and Final Practice",
  sub: "An interview framework, three full examples (fraud, recommendations, RAG), and how to present your background",
  main: true,
  intro: String.raw`This is where all the pieces come together: the model, data, Kafka, the feature store, serving, Temporal and monitoring. In an ML system design interview there is no single right answer. They check whether you ask the right questions, justify trade-offs, and think about the system end to end, not just about the model.`,
  html: String.raw`
  <h2>The framework: 8 steps in 45 minutes</h2>
  <div class="concept">
    <ol class="tight">
      <li><b>Business goal and metric</b> (5 min): what are we trying to improve? How is it measured in the business (revenue, fraud blocked, watch time)? And which offline metric correlates with it?</li>
      <li><b>Constraints</b>: scale (QPS, users, items), latency, freshness (how fast a new event must be reflected), cost, privacy and regulation, explainability.</li>
      <li><b>Data and labels</b>: where does the label come from? Explicit (annotation) or implicit (a click)? When does it arrive (immediately or after 60 days)? Bias in the data? How much is there?</li>
      <li><b>Features</b>: user, item, context, interactions. Which are batch and which real-time? How do you avoid leakage and skew?</li>
      <li><b>Model</b>: a simple baseline (rules, popularity, logistic regression) → GBDT → deep learning, only when justified. The loss, handling imbalance.</li>
      <li><b>Offline evaluation</b>: a time-based split, metrics, analysis by segment.</li>
      <li><b>Serving</b>: batch/online/streaming, architecture, latency budget, fallback, scale.</li>
      <li><b>Online and iteration</b>: A/B tests, monitoring (system, drift, performance), retraining, feedback loops.</li>
    </ol>
    <div class="note interview"><b>In the interview:</b> draw an end-to-end diagram with simple boxes first, and only then dive in. And say explicitly "there's a trade-off here between X and Y; I'd choose X because…". Interviewers remember the reasoning more than the choice.</div>
  </div>

  <h2>Example 1: real-time payment fraud detection</h2>
  <div class="concept">
    <h4>1–2. Goal and constraints</h4>
    <p>Reduce fraud losses without hurting legitimate customers. 2,000 TPS at peak, a decision within <b>100ms</b> (inside the payment flow), 0.1% fraud. The business metric: dollars saved minus the cost of friction (customers blocked by mistake, analyst cost).</p>
    <h4>3. Labels</h4>
    <p>Chargebacks arrive after 30–90 days (<b>label delay</b>), and for some of the transactions we blocked we will never know whether they were fraud (<b>selective labels</b>). So: analysts label the cases in manual review, and a small random share of medium-risk transactions is approved anyway in order to learn (exploration).</p>
    <h4>4. Features</h4>
    <ul class="tight">
      <li><b>Real-time / velocity</b> (Flink on Kafka): number of transactions in 5 minutes / an hour per card, per device, per IP; cumulative amount; distinct countries in the last hour.</li>
      <li><b>Batch</b>: user history (average amount, time since the account was opened), merchant risk, device/user embeddings.</li>
      <li><b>Context</b>: the amount relative to the user's average, the hour, a new device, distance from the usual location.</li>
    </ul>
    <h4>5–6. Model and evaluation</h4>
    <p>GBDT (LightGBM) with class weights, fast on CPU (milliseconds). A time-based split. Metrics: PR-AUC, recall at a fixed FPR, and <b>dollars</b>: weight by transaction amount. Later: graph features (cards that share a device) or a sequence model.</p>
    <h4>7. Serving</h4>
    <figure class="diagram" style="box-shadow:none;margin:8px 0">
      <svg viewBox="0 0 720 200" role="img" aria-label="Fraud detection architecture">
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
      <li>A stateless scoring service fetches features with a batch GET from Redis, runs the model, and returns a score. A <b>timeout</b> on the fetch with default values; if the model is unavailable, <b>fall back</b> to rules. The payment never fails because of ML.</li>
      <li>Three thresholds: above 0.95 block; 0.6–0.95 step-up verification (3DS/OTP) or manual review; below that approve.</li>
      <li><b>Manual review as a Temporal workflow</b>: create a case, hold the transaction, wait for a <b>signal</b> from the analyst with a 24-hour timer (after it: escalation or an automatic decision), and finally activities to release or cancel and notify the customer. The analyst's label is sent to Kafka for the next training run.</li>
      <li>Every decision is logged to Kafka with the features and the model version ⇒ joined with chargebacks when they arrive ⇒ training without skew.</li>
    </ul>
    <h4>8. Monitoring and iteration</h4>
    <p>Latency and fallback rate; score distribution and block rate per hour (a jump = a bug or an attack); feature drift; weekly precision from manual reviews; recall once the chargebacks arrive. <b>Fraud is an adversarial problem</b>: fraudsters adapt, so you need frequent retraining and fast rules to respond to a new attack.</p>
  </div>
  <div data-ex="cost"></div>

  <h2>Example 2: a recommendation system / feed</h2>
  <div class="concept">
    <p><b>Goal</b>: long-term engagement (not just clicks, which lead to clickbait). Millions of items, tens of millions of users, 200ms latency per page.</p>
    <p><b>A funnel architecture</b>, because you can't run a heavy model over millions of items for every request:</p>
    <ol class="tight">
      <li><b>Candidate generation</b> (millions → hundreds): several sources in parallel: <b>two-tower</b> (a user tower and an item tower ⇒ embeddings; ANN over the item embeddings), collaborative filtering, popular items, "more from the same creator". Fast and cheap, high recall.</li>
      <li><b>Ranking</b> (hundreds → tens): a heavier model (GBDT or a DNN) with rich user×item×context features. Predicts several targets (click, watch time, like) and combines them (multi-task).</li>
      <li><b>Re-ranking</b>: diversity, removing already-seen items, business rules, fairness, mixing in new content (exploration).</li>
    </ol>
    <ul class="tight">
      <li><b>Cold start</b>: a new user: popular by country/age, onboarding ("what interests you"), session features. A new item: content features (a text/image embedding) instead of interaction history.</li>
      <li><b>Logging</b>: every impression (including what wasn't clicked!) with its position ⇒ Kafka ⇒ labels. <b>Position bias</b>: an item in slot 1 gets clicked more because of its position; correct for it with position as a feature in training (fixed at inference) or with inverse propensity weighting.</li>
      <li><b>Evaluation</b>: offline: recall@k for the candidate stage, NDCG for ranking. Online: A/B tests on watch time and retention.</li>
      <li><b>Infra</b>: item embeddings computed in batch and loaded into an ANN index; the user embedding in real time or from a cache; features in a feature store; Temporal for the daily pipeline of training → rebuilding the index → an atomic swap.</li>
    </ul>
  </div>

  <h2>Example 3: an LLM-based support assistant (RAG)</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Ingestion</b>: help articles and resolved tickets ⇒ cleaning ⇒ <b>chunking</b> (by structure, 300–800 tokens with overlap) ⇒ embeddings ⇒ a vector DB, with metadata (product, language, date). Event-driven updates (Kafka/CDC) or a scheduled workflow.</li>
      <li><b>Retrieval</b>: hybrid (BM25 + vectors), filtering by metadata and permissions, then a <b>reranker</b> (a cross-encoder) over the top 50.</li>
      <li><b>Generation</b>: a prompt with the chunks and an instruction to answer only from them and cite. Streaming for the experience.</li>
      <li><b>Evaluation</b>: a golden set of questions and answers; retrieval metrics (recall@k); correctness and faithfulness (is the answer supported by the sources) with an LLM-as-judge calibrated against human labels; and in production: escalation rate to a human agent, user feedback.</li>
      <li><b>Production</b>: a cache for repeated questions, rate limits and retries against the model API, fallback to a human agent, guardrails (PII, prompt injection), cost per conversation. If there are tools and actions (a refund), run the agent as a <b>Temporal workflow</b>: every model and tool call is an activity with retries, and human approval for sensitive actions comes in as a signal.</li>
    </ul>
  </div>

  <h2>ML coding: four implementations to know by heart</h2>
  <div class="concept">
    <p>Many ML Engineer interviews have a coding round: "implement X in NumPy". They check vectorization, shapes and numerical stability. Write each of these once or twice without looking.</p>
    <h4>1. Stable softmax and cross-entropy</h4>
    <p>\(e^{z}\) with \(z = 1000\) overflows. Since \(\text{softmax}(z) = \text{softmax}(z - c)\) for any constant \(c\), subtract the maximum before the exp. For the loss, use <b>log-sum-exp</b> directly, without taking the \(\log\) of a probability that could be 0:</p>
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

  <h4>2. Linear regression with gradient descent</h4>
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
        g = p - y                          <span class="c"># the "error × input" gradient (see Calculus)</span>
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
  <div class="note interview"><b>In the interview:</b> once the code works, they will ask about complexity (k-means: \(O(nkd)\) per iteration), memory (the \(n\times k\) distance matrix; for large data compute it in chunks or with \(\|x\|^2 - 2x\cdot c + \|c\|^2\)), and edge cases (an empty cluster, features on different scales). Say it before they ask.</div>

  <h2>How to present your background</h2>
  <div class="concept">
    <p>You are not "a developer who wants to move into ML". You are exactly the profile most teams are missing:</p>
    <ul class="tight">
      <li><b>Full Stack</b>: you know how to build real services, APIs, databases, monitoring, CI/CD, and to think about the user. Most models fail on the way to production, not in the notebook. Give a concrete example of a system you built and what its scale was.</li>
      <li><b>Electrical Engineering</b>: math, signals, probability and optimization are not new to you. Convolution, filters, noise and SNR, dynamic systems and stability. Use these analogies in the interview; they show deep understanding.</li>
      <li><b>One end-to-end ML project</b> is worth more than ten courses. If you don't have one, build one before the interview: real data → model → API → Docker → basic monitoring. You'll be able to talk about every decision.</li>
    </ul>
    <div class="note interview"><b>Behavioral questions</b>: prepare 4–5 stories in the <b>STAR</b> format (Situation, Task, Action, Result, with numbers): a production incident you solved, a contested technical decision, something you learned fast, a project that failed and what you learned, influence on another team.</div>
  </div>

  <h2>Pre-interview checklist</h2>
  <div class="concept">
    <ul class="tight">
      <li>☐ Derive by heart: the gradient of logistic regression, softmax + cross-entropy.</li>
      <li>☐ Explain in a minute: bias-variance, regularization, precision/recall, ROC vs PR, data leakage.</li>
      <li>☐ Implement in NumPy without looking anything up: linear regression with GD, k-means, stable softmax, cosine similarity.</li>
      <li>☐ Explain the Transformer and attention, and compute a model's memory.</li>
      <li>☐ Draw a serving architecture with a feature store, Kafka and monitoring.</li>
      <li>☐ Kafka: partitions, consumer groups, ordering, acks/ISR, delivery semantics.</li>
      <li>☐ Temporal: workflow vs activity, replay and determinism, retries and idempotency, signals.</li>
      <li>☐ Go through <a href="#mock">the mock interview</a> until every question is at "Knew it", and pass <a href="#exam">the final exam</a> above 12/15.</li>
      <li>☐ Prepare 2–3 questions for the interviewer: "What does the path of a model from experiment to production look like here?", "How do you monitor models?", "How is the work split between ML Engineers and Data Scientists?".</li>
    </ul>
  </div>
  `,
  exercises: {
    cost: {
      title: "Choosing a threshold by cost",
      task: String.raw`<p>Per million transactions. Threshold A: 200 missed frauds and 5,000 false blocks. Threshold B: 120 missed frauds and 15,000 false blocks. A missed fraud costs $300, a false block costs $5. What is the total cost of the <b>cheaper</b> of the two thresholds, in dollars?</p>`,
      answer: 85000, tol: 0, placeholder: "number",
      solution: String.raw`<p>A: \(200\times300 + 5{,}000\times5 = 60{,}000 + 25{,}000 = \$85{,}000\).<br>B: \(120\times300 + 15{,}000\times5 = 36{,}000 + 75{,}000 = \$111{,}000\).</p><p>A is cheaper, even though B "catches more fraud" (higher recall). And if the cost of a false block includes a customer who churns, the gap grows even more. That's why you choose a threshold by cost and not by a metric.</p>`,
    },
  },
  quiz: [
    { q: "What is the first thing to do in an ML system design interview?",
      o: ["Pick a neural network architecture and a loss", "Clarify the business goal, the metric and the constraints", "Draw the database schema for the features", "Choose a cloud provider and a GPU type"], a: 1,
      why: "Without understanding what you're trying to improve and under which constraints (latency, scale, labels), every technical choice is a guess." },
    { q: "Why are recommendation systems built as a funnel (candidates → ranking → re-ranking)?",
      o: ["It makes the code easier to split between teams", "One model can't learn both users and items", "You can't run a heavy model over millions of items per request", "To save on storage for the embeddings"], a: 2,
      why: "A trade-off between recall and cost. Two-tower + ANN narrow millions down to hundreds in milliseconds, then a heavy ranker runs on the hundreds." },
    { q: "In a fraud system, the labels (chargebacks) arrive after 60 days. What is the main consequence?",
      o: ["You can't train a model until all the labels arrive", "You need to retrain every day to compensate", "Real performance monitoring is delayed; you need proxy metrics", "None, since the labels arrive eventually"], a: 2,
      why: "Label delay. Meanwhile you monitor the prediction and feature distributions, and use analyst labels as a fast label." },
    { q: "The feature service doesn't answer in time inside the payment flow. What is right?",
      o: ["Return an error and cancel the payment to be safe", "Wait until it answers, because the decision matters", "Always approve and review the transaction afterwards", "A timeout with default values, or a fallback to rules"], a: 3,
      why: "An ML system shouldn't take down the product. A degraded mode with rules, and an alert to the team." },
    { q: "In RAG, what does a reranker add after vector search?",
      o: ["A more accurate model that re-scores a few candidates", "It creates better embeddings for the documents", "It shortens the answer to save tokens", "It filters documents by the user's permissions"], a: 0,
      why: "A bi-encoder (embeddings) is fast but coarse. A cross-encoder sees the question and the document together, more accurate and more expensive, so only on the top-k." },
  ],
  open: [
    { q: "Design a real-time fraud detection system for payments.",
      a: String.raw`<p>(See example 1 in this chapter.) Points that must come up: a goal in dollars, ~100ms latency inside the payment flow, label delay and selective labels, velocity features from Kafka + Flink into the online store, GBDT with class weights, a time-based split and PR-AUC, cost-based thresholds (block / verify / manual review), a fallback to rules, manual review as a workflow with a signal, logging of features and predictions, and monitoring for an adversarial problem.</p>` },
    { q: "Design a recommendation system for the feed of an app with 50M users.",
      a: String.raw`<p>(See example 2.) Goal: long-term engagement. The funnel: candidate generation (two-tower + ANN, CF, popular) → ranking (multi-task) → re-ranking (diversity, rules, exploration). Cold start, position bias, impression logging through Kafka, offline (recall@k, NDCG) and online (A/B on retention). Infra: batch embeddings, an ANN index rebuilt and swapped atomically, a feature store, a daily pipeline.</p>` },
    { q: "Tell me about a project you built end to end. What would you do differently today?",
      a: String.raw`<p>There's no model answer. A recommended structure:</p>
      <ul class="tight"><li><b>The problem and the metric</b>: why it mattered, and how you measured success.</li>
      <li><b>The architecture</b>: a quick sketch, and the scale.</li>
      <li><b>One hard decision</b> with its trade-off.</li>
      <li><b>Something that went wrong in production</b> and how you found and fixed it.</li>
      <li><b>The result in numbers</b>.</li>
      <li><b>What you'd do differently</b>: shows maturity. For example "I'd log features from day one" or "I'd start from a simpler baseline".</li></ul>
      <p>As a Full Stack developer, you can pick a non-ML project and show the same abilities: scale, monitoring, reliability, and how they translate to ML systems.</p>` },
  ],
});
