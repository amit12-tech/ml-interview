/* Chapter 6: Evaluation metrics */
G.chapter({
  id: "metrics",
  group: "ml",
  title: "Evaluation Metrics",
  sub: "Confusion matrix, precision/recall/F1, ROC-AUC vs PR-AUC, regression and ranking metrics, calibration",
  main: true,
  intro: String.raw`"The model is 95% accurate" means nothing without context. Interviewers check whether you can pick a metric that fits the business problem, and whether you understand the trade-offs between metrics.`,
  html: String.raw`
  <h2>Confusion matrix</h2>
  <div class="concept">
    <div class="cm" style="max-width:420px">
      <div></div><div class="h">Predicted: positive</div><div class="h">Predicted: negative</div>
      <div class="h">Actually positive</div><div class="tp"><b>TP</b>Correctly caught</div><div class="fn"><b>FN</b>Missed</div>
      <div class="h">Actually negative</div><div class="fp"><b>FP</b>False alarm</div><div class="tn"><b>TN</b>Correctly rejected</div>
    </div>
    <div class="math">\[ \text{Precision} = \frac{TP}{TP+FP} \qquad \text{Recall} = \frac{TP}{TP+FN} \qquad F_1 = \frac{2PR}{P+R} \]</div>
    <ul class="tight">
      <li><b>Precision</b>: "of what I flagged, how much was real?" Matters when FP is expensive: spam filtering that blocks an important email, an irrelevant recommendation.</li>
      <li><b>Recall</b> (= sensitivity, TPR): "of all the positives, how many did I find?" Matters when FN is expensive: cancer, fraud, a safety failure.</li>
      <li><b>F1</b>: the harmonic mean, low if either one is low. \(F_\beta\) gives recall \(\beta\) times more weight.</li>
      <li><b>Specificity</b> = TN/(TN+FP). <b>FPR</b> = 1 − specificity.</li>
      <li><b>Accuracy</b> = (TP+TN)/all. Misleading on imbalanced data.</li>
    </ul>
    <div class="note analogy"><b>Analogy:</b> a fishing net. Recall: how many of the fish in the sea you caught. Precision: how much of what's in the net is fish and not old boots. A huge net = high recall, low precision.</div>
  </div>

  <div data-widget="threshold"></div>
  <div data-ex="f1"></div>

  <h2>ROC-AUC vs PR-AUC</h2>
  <div class="concept">
    <p>Neither metric depends on a particular threshold: they summarize all thresholds.</p>
    <ul class="tight">
      <li><b>ROC</b>: TPR (recall) against FPR. <b>AUC</b> = the probability that a random positive example gets a higher score than a random negative one. 0.5 = guessing, 1 = perfect.</li>
      <li><b>PR curve</b>: precision against recall. Its baseline is the positive rate (for example 0.01), not 0.5.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> "Why PR-AUC and not ROC-AUC for fraud?" When negatives are 99.9%, the FPR stays small even with thousands of false positives (the denominator is huge), so ROC looks excellent. Precision exposes it immediately. ROC-AUC is good for comparing ranking ability when the classes are fairly balanced.</div>
  </div>
  <div data-ex="fpr"></div>

  <h2>Regression metrics</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>Metric</th><th>Formula</th><th>When</th></tr></thead>
    <tbody>
      <tr><td><b>MSE / RMSE</b></td><td>\(\frac1n\sum(y-\hat y)^2\)</td><td>Punishes large errors heavily. RMSE is in the units of \(y\).</td></tr>
      <tr><td><b>MAE</b></td><td>\(\frac1n\sum|y-\hat y|\)</td><td>Robust to outliers. Minimizing it gives the median.</td></tr>
      <tr><td><b>MAPE</b></td><td>\(\frac1n\sum|\frac{y-\hat y}{y}|\)</td><td>Percentages, easy to explain. Blows up when \(y\approx0\).</td></tr>
      <tr><td><b>\(R^2\)</b></td><td>\(1 - \frac{SS_{res}}{SS_{tot}}\)</td><td>How much of the variance is explained. 0 = same as predicting the mean.</td></tr>
      <tr><td><b>Quantile loss</b></td><td>pinball</td><td>When you want P90, e.g. an "almost certain" delivery time.</td></tr>
    </tbody>
  </table></div>

  <h2>Ranking and recommendation metrics</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Precision@k / Recall@k</b>: how many of the top \(k\) are relevant.</li>
      <li><b>MRR</b>: the mean of \(1/\text{rank}\) of the first relevant result. Good for search with a single correct answer.</li>
      <li><b>NDCG@k</b>: accounts for graded relevance and position, with a logarithmic discount. The standard in search and recommendations.</li>
      <li><b>MAP</b>: the mean precision at each position where there is a relevant item.</li>
      <li>Beyond accuracy: coverage, diversity, novelty. And finally, an online metric (CTR, watch time, conversions) in an A/B test.</li>
    </ul>
  </div>

  <h2>Calibration</h2>
  <div class="concept">
    <p>A calibrated model: of all the examples that got 0.8, about 80% really are positive. It matters when the probability itself is used: risk-based pricing, multiplying CTR by a bid value in ad auctions, or combining several models.</p>
    <ul class="tight">
      <li>Check it with a <b>reliability diagram</b> and the <b>Brier score</b> / ECE.</li>
      <li>Fix it with <b>Platt scaling</b> (a logistic fit on the score) or <b>isotonic regression</b>, on a separate validation set. For neural networks: <b>temperature scaling</b>.</li>
      <li>Deep networks tend to be overconfident; resampling and class weights break calibration.</li>
    </ul>
  </div>

  <h2>Offline vs online</h2>
  <div class="concept">
    <p>A better offline metric doesn't guarantee an improvement in production. Reasons: the historical data was shaped by the old model (feedback loop / selection bias), the metric isn't aligned with the business goal, higher latency hurts the experience, or distribution shift.</p>
    <p>So: offline metric as a filter → shadow mode → an A/B test with a business metric and guardrails.</p>
  </div>
  `,
  exercises: {
    f1: {
      title: "Precision, recall, F1",
      task: String.raw`<p>TP = 40, FP = 10, FN = 40. What is the F1?</p>`,
      answer: 2 * 0.8 * 0.5 / 1.3, tol: 0.005,
      hint: String.raw`<p>Precision = 40/50, Recall = 40/80.</p>`,
      solution: String.raw`<p>P = 0.8, R = 0.5. \(F_1 = \frac{2\cdot0.8\cdot0.5}{1.3} \approx 0.615\). Notice it is closer to the lower of the two, unlike a plain average (0.65).</p>`,
    },
    fpr: {
      title: "Why ROC misleads",
      task: String.raw`<p>1,000,000 transactions, 1,000 of them fraud. The model catches 900, and also flags 9,990 legitimate transactions. What is the FPR? (Then compute the precision yourself.)</p>`,
      answer: 9990 / 999000, tol: 0.01, placeholder: "e.g. 0.05",
      solution: String.raw`<p>FPR = 9,990 / 999,000 = <b>0.01</b>, which looks great. But precision = 900 / (900 + 9,990) ≈ <b>0.083</b>: 11 out of every 12 alerts are false. ROC "hides" this, PR exposes it.</p>`,
    },
  },
  quiz: [
    { q: "In a cancer detection model, what matters most to maximize?",
      o: ["Precision", "Accuracy", "Recall", "Specificity"], a: 2,
      why: "A miss (FN) costs lives. Extra unnecessary follow-up tests (FP) are preferable to a patient who isn't detected." },
    { q: "In a spam filter, which mistake is usually more expensive?",
      o: ["FP: an important email went to spam", "FN: spam reached the inbox", "They are the same", "Neither"], a: 0,
      why: "Missing a job offer because it went to spam is worse than deleting one more ad. So you aim for high precision." },
    { q: "What does ROC-AUC = 0.85 mean?",
      o: ["The model is right on 85% of examples at a 0.5 threshold", "In a random (positive, negative) pair, the positive scores higher 85% of the time", "The model's precision is 0.85 at every threshold", "85% of the positive examples were caught by the model"], a: 1,
      why: "AUC is a ranking metric. It is the probability that the model ranks a random positive-negative pair correctly." },
    { q: "What happens to precision and recall when you raise the decision threshold?",
      o: ["Both go up", "Both go down", "Precision goes down, recall goes up", "Precision usually goes up, recall goes down"], a: 3,
      why: "A higher threshold = flag less, only the confident cases. Fewer FPs (precision rises), more misses (recall falls)." },
    { q: "Your regression target has extreme outliers and you don't want them to dominate. Which loss?",
      o: ["MSE", "MAE or Huber", "Cross-entropy", "Hinge"], a: 1,
      why: "MSE penalizes squared error, so a single outlier dominates. MAE is linear; Huber combines them: quadratic near 0 and linear far away." },
    { q: "An ad model predicts CTR, and the auction bid = CTR × value per click. Which property is most critical?",
      o: ["Calibration: the probability must be right in value", "A high ROC-AUC, to rank ads correctly", "High recall, so no clicks are missed", "A small model, to meet the auction latency"], a: 0,
      why: "When you multiply the probability by money, good ranking isn't enough. A CTR predicted at 2% when the truth is 1% means paying double." },
  ],
  open: [
    { q: "How would you choose a threshold for a fraud detection model?",
      a: String.raw`<p>Not 0.5. Define the costs: what a missed fraud costs (FN: the transaction amount + chargeback), and what blocking a legitimate customer costs (FP: friction, churn, analyst time).</p>
      <p>On a validation set, compute the expected total cost at each threshold and pick the minimum. Alternatively, an operational constraint: "the team has capacity for 500 reviews a day" ⇒ the threshold that gives 500 alerts, and report the recall at that point.</p>
      <p>You can also use several thresholds: above 0.95 block automatically, 0.7–0.95 send to manual review or extra verification (2FA), below that approve. And monitor in production, because the fraud rate changes.</p>` },
    { q: "AUC went up offline, but the A/B test showed no improvement. What could the reasons be?",
      a: String.raw`<ul class="tight"><li>The offline metric isn't aligned with the business goal (global AUC versus what happens in the top 10).</li>
      <li>Training-serving skew: features are computed differently in production.</li>
      <li>A feedback loop: the historical data was generated by the old model's decisions.</li>
      <li>Higher latency that hurts the experience.</li>
      <li>Distribution shift between the training period and the experiment.</li>
      <li>The experiment is underpowered, or the improvement is too small to notice.</li>
      <li>The improvement is in an irrelevant population (for example new users who barely appear).</li></ul>` },
  ],
});

/* ---------- widget: classification threshold ---------- */
G.widget("threshold", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>The decision threshold</h3>
    <div class="sub">The distribution of model scores for negative (gray) and positive (blue) examples. Move the threshold and watch the confusion matrix and the metrics change. Then lower the positive rate and see what happens to precision.</div>
    <svg viewBox="0 0 400 170" role="img" aria-label="Score distributions and a threshold"></svg>
    <div class="ctrl">
      <label>Threshold <input type="range" min="0.02" max="0.98" step="0.01" value="0.5"><output></output></label>
      <label>Class separation <input type="range" min="0.5" max="4" step="0.1" value="2"><output></output></label>
      <label>Positive rate <input type="range" min="1" max="50" step="1" value="30"><output></output></label>
    </div>
    <div class="cm">
      <div></div><div class="h">Predicted +</div><div class="h">Predicted −</div>
      <div class="h">Actual +</div><div class="tp"><b data-s="tp"></b>TP</div><div class="fn"><b data-s="fn"></b>FN</div>
      <div class="h">Actual −</div><div class="fp"><b data-s="fp"></b>FP</div><div class="tn"><b data-s="tn"></b>TN</div>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="p"></b><small>Precision</small></div>
      <div class="stat"><b data-s="r"></b><small>Recall</small></div>
      <div class="stat"><b data-s="f1"></b><small>F1</small></div>
      <div class="stat"><b data-s="acc"></b><small>Accuracy</small></div>
      <div class="stat"><b data-s="fpr"></b><small>FPR</small></div>
    </div>`;
  const ins = [...el.querySelectorAll("input")];
  const svg = el.querySelector("svg");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const N = 1000;
  // Scores: logistic of a normal around ±sep/2 in logit space.
  const pdf = (z, m) => Math.exp(-0.5 * (z - m) ** 2) / Math.sqrt(2 * Math.PI);
  const cdf = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  const logit = (p) => Math.log(p / (1 - p));
  function draw() {
    const [th, sep, pr] = ins.map(i => +i.value);
    ins[0].nextElementSibling.textContent = th.toFixed(2);
    ins[1].nextElementSibling.textContent = sep.toFixed(1);
    ins[2].nextElementSibling.textContent = pr + "%";
    const nPos = N * pr / 100, nNeg = N - nPos;
    const zt = logit(th);
    const recall = 1 - cdf(zt - sep / 2), fprv = 1 - cdf(zt + sep / 2);
    const tp = nPos * recall, fn = nPos - tp, fp = nNeg * fprv, tn = nNeg - fp;
    const P = tp + fp ? tp / (tp + fp) : 0, R = recall;
    const F = P + R ? 2 * P * R / (P + R) : 0;
    const W = 380, H = 130, x0 = 10;
    // Densities over score s in (0,1) via change of variables, scaled to fit the box.
    const S = Array.from({ length: 199 }, (_, i) => (i + 1) / 200);
    const dens = (m, n) => S.map(s => pdf(logit(s), m) / (s * (1 - s)) * n);
    const dN = dens(-sep / 2, nNeg), dP = dens(sep / 2, nPos);
    // Cap the scale at the 97th percentile so the spikes near 0/1 don't flatten everything.
    const all = [...dN, ...dP].sort((a, b) => a - b);
    const top = all[Math.floor(all.length * 0.97)] || 1;
    const pathFor = (d) => d.map((v, i) => `${(x0 + S[i] * W).toFixed(1)},${(H + 10 - Math.min(v / top * (H - 8), H)).toFixed(1)}`).join(" ");
    const tx = x0 + th * W;
    svg.innerHTML = `
      <rect x="${tx}" y="0" width="${x0 + W - tx}" height="${H + 10}" fill="var(--accent-soft)" opacity=".5"/>
      <polyline points="${x0},${H + 10} ${pathFor(dN)} ${x0 + W},${H + 10}" fill="var(--ink-soft)" fill-opacity=".25" stroke="var(--ink-soft)" stroke-width="1.5"/>
      <polyline points="${x0},${H + 10} ${pathFor(dP)} ${x0 + W},${H + 10}" fill="var(--accent)" fill-opacity=".25" stroke="var(--accent)" stroke-width="2"/>
      <line x1="${tx}" y1="0" x2="${tx}" y2="${H + 10}" stroke="var(--bad)" stroke-width="2.5"/>
      <text x="${tx + 5}" y="14" class="d-small" text-anchor="start">predicted positive</text>
      <text x="${x0}" y="${H + 26}" class="d-small" text-anchor="start">0</text><text x="${x0 + W}" y="${H + 26}" class="d-small" text-anchor="end">1</text>
      <text x="200" y="${H + 26}" class="d-small" text-anchor="middle">model score</text>`;
    const r = (v) => Math.round(v).toLocaleString("en-US");
    q("tp").textContent = r(tp); q("fn").textContent = r(fn); q("fp").textContent = r(fp); q("tn").textContent = r(tn);
    q("p").textContent = P.toFixed(2); q("r").textContent = R.toFixed(2); q("f1").textContent = F.toFixed(2);
    q("acc").textContent = ((tp + tn) / N).toFixed(2); q("fpr").textContent = fprv.toFixed(3);
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
