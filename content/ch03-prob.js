/* Chapter 3: Probability & statistics */
G.chapter({
  id: "prob",
  group: "math",
  title: "Probability and Statistics",
  sub: "Distributions, Bayes, MLE/MAP, hypothesis testing, entropy and KL",
  intro: String.raw`Models don't return "an answer". They return a probability. This chapter gives you the language to explain where loss functions come from, why regularization works, and how you know an A/B test really succeeded.`,
  html: String.raw`
  <h2>Basic concepts</h2>
  <div class="concept">
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>Expectation \(E[X]\)</dt><dd>The weighted average: \(\sum x\,p(x)\). Always linear: \(E[aX+bY] = aE[X]+bE[Y]\), even when they are dependent.</dd>
      <dt>Variance \(\mathrm{Var}(X)\)</dt><dd>\(E[(X-\mu)^2] = E[X^2] - \mu^2\). \(\mathrm{Var}(aX) = a^2\mathrm{Var}(X)\).</dd>
      <dt>Covariance</dt><dd>\(E[(X-\mu_X)(Y-\mu_Y)]\). Positive = they rise together.</dd>
      <dt>Correlation \(\rho\)</dt><dd>Covariance normalized to \([-1, 1]\). Measures only a <b>linear</b> relationship. \(\rho=0\) does not mean independence (e.g. \(Y = X^2\)).</dd>
      <dt>Independence</dt><dd>\(P(A\cap B) = P(A)P(B)\). Independent ⇒ covariance 0, but not the other way round.</dd>
    </dl>
    <div class="note trap"><b>Trap:</b> correlation ≠ causation. Ice cream sales and drownings rise together because of a third factor (summer). This comes up a lot in interviews about A/B testing and features.</div>
  </div>

  <h2>The distributions you need to know</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>Distribution</th><th>Describes</th><th>Mean</th><th>Variance</th><th>In ML</th></tr></thead>
    <tbody>
      <tr><td><b>Bernoulli(p)</b></td><td>One trial: success/failure</td><td>\(p\)</td><td>\(p(1-p)\)</td><td>binary classification, log-loss</td></tr>
      <tr><td><b>Binomial(n,p)</b></td><td>Number of successes out of \(n\)</td><td>\(np\)</td><td>\(np(1-p)\)</td><td>CTR, conversions in A/B</td></tr>
      <tr><td><b>Categorical</b></td><td>One of \(K\) categories</td><td>–</td><td>–</td><td>softmax, the next token in an LLM</td></tr>
      <tr><td><b>Poisson(λ)</b></td><td>Number of events in a time window</td><td>\(\lambda\)</td><td>\(\lambda\)</td><td>requests per second, counts</td></tr>
      <tr><td><b>Normal(μ,σ²)</b></td><td>The sum of many small effects</td><td>\(\mu\)</td><td>\(\sigma^2\)</td><td>noise, weight initialization, MSE</td></tr>
      <tr><td><b>Exponential(λ)</b></td><td>Time until the next event</td><td>\(1/\lambda\)</td><td>\(1/\lambda^2\)</td><td>arrival times, queues</td></tr>
    </tbody>
  </table></div>
  <div class="concept">
    <h3>The Central Limit Theorem <span class="en">· CLT</span></h3>
    <p>The mean of many independent samples is approximately normally distributed, <b>no matter</b> what the original distribution is, with standard deviation \(\sigma/\sqrt n\). This is what lets you build confidence intervals for CTR or for average latency.</p>
    <p>The 68–95–99.7 rule: within \(\pm1\sigma\), \(\pm2\sigma\), \(\pm3\sigma\) of the mean.</p>
    <div class="note ee"><b>From your EE degree:</b> this is why thermal noise is normal, and why averaging \(n\) measurements improves SNR by \(\sqrt n\) and not by \(n\).</div>
  </div>

  <h2>Bayes' theorem</h2>
  <div class="concept">
    <div class="math">\[ P(A\mid B) = \frac{P(B\mid A)\,P(A)}{P(B)} \qquad \text{posterior} = \frac{\text{likelihood}\times\text{prior}}{\text{evidence}} \]</div>
    <p>The classic example: a test for a rare disease. Even a "99% accurate" test gives lots of false positives when the disease is rare, because there are many more healthy people for the test to be wrong about. This is the <b>base rate fallacy</b>, and it is exactly the situation in fraud detection: even a good model will flood analysts with false alarms if only 0.1% of transactions are fraud.</p>
  </div>
  <div data-widget="bayes"></div>
  <div data-ex="bayes"></div>

  <div class="concept">
    <h3>Naive Bayes</h3>
    <p>Assume the features are independent given the class: \(P(x_1..x_d\mid y) = \prod_i P(x_i\mid y)\). The assumption is almost always wrong, and yet the classifier works well on text (spam) because it only needs to rank correctly, not estimate exact probabilities. Fast, needs little data, an excellent baseline.</p>
  </div>

  <h2>MLE and MAP: where loss functions come from</h2>
  <div class="concept">
    <h3>Maximum Likelihood Estimation</h3>
    <p>Pick the parameters under which the data we saw is most likely. In practice we maximize the log-likelihood (a sum instead of a product, and numerically stable):</p>
    <div class="math">\[ \hat\theta_{MLE} = \arg\max_\theta \sum_i \log p(x_i\mid\theta) \]</div>
    <ul class="tight">
      <li>A coin: 7 heads out of 10 ⇒ \(\hat p = 0.7\).</li>
      <li><b>Normal</b> noise around the prediction ⇒ MLE is equivalent to <b>MSE</b>.</li>
      <li>A <b>Bernoulli</b> label ⇒ MLE is equivalent to <b>binary cross-entropy</b> (log-loss).</li>
      <li>A categorical label ⇒ <b>cross-entropy</b> with softmax. This is also how LLMs are trained: next-token prediction.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> "Why cross-entropy and not MSE for classification?" Because it follows from MLE on a Bernoulli, it is convex for logistic regression (MSE with a sigmoid is not), and its gradient doesn't vanish when the model is confidently wrong.</div>
  </div>
  <div class="concept">
    <h3>MAP: adding a prior</h3>
    <div class="math">\[ \hat\theta_{MAP} = \arg\max_\theta \Big[\sum_i \log p(x_i\mid\theta) + \log p(\theta)\Big] \]</div>
    <p>The prior is regularization: a <b>normal prior</b> on the weights = <b>L2</b> (Ridge, weight decay). A <b>Laplace prior</b> = <b>L1</b> (Lasso). The more data you have, the more the likelihood dominates and the less the prior matters.</p>
  </div>
  <div data-ex="mle"></div>

  <h2>Entropy, cross-entropy and KL</h2>
  <div class="concept">
    <div class="math">\[ H(p) = -\sum_x p(x)\log p(x) \qquad H(p,q) = -\sum_x p(x)\log q(x) \qquad D_{KL}(p\|q) = H(p,q) - H(p) \]</div>
    <ul class="tight">
      <li><b>Entropy</b>: how much "surprise" or uncertainty a distribution has. A fair coin = 1 bit. Used in decision trees (information gain).</li>
      <li><b>Cross-entropy</b>: the cost of encoding \(p\) with a code built for \(q\). The classification loss.</li>
      <li><b>KL divergence</b>: the "distance" between distributions. Not symmetric and always \(\ge 0\). Shows up in VAEs, knowledge distillation, RLHF (so the model doesn't drift too far from the original) and in measuring data drift.</li>
    </ul>
    <div class="note ee"><b>From your EE degree:</b> this is Shannon's information theory, the same entropy from your communications course.</div>
  </div>
  <div data-ex="entropy"></div>

  <h2>Hypothesis testing and A/B testing</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>\(H_0\)</b>: there is no difference between A and B. <b>p-value</b>: the probability of seeing a result at least as extreme as the one we saw, <b>if \(H_0\) is true</b>. It is <b>not</b> the probability that \(H_0\) is true.</li>
      <li><b>Type I</b> (\(\alpha\), usually 5%): we declared a difference when there is none. A false positive.</li>
      <li><b>Type II</b> (\(\beta\)): we missed a real difference. <b>Power</b> = \(1-\beta\), usually 80%.</li>
      <li>A 95% <b>confidence interval</b>: if we repeated the experiment many times, 95% of the intervals we build would contain the true value.</li>
      <li>The required sample size grows like \(1/\delta^2\): to detect an effect half as large you need 4× the users.</li>
    </ul>
    <div class="note trap"><b>A/B traps:</b> <b>peeking</b> (checking every day and stopping when it is significant inflates false positives); <b>multiple testing</b> (20 metrics ⇒ one is "significant" by chance; Bonferroni); the <b>novelty effect</b>; <b>network effects</b> (users in different groups influence each other); <b>SRM</b> (sample ratio mismatch: if you asked for 50/50 and got 52/48, the assignment has a bug).</div>
  </div>
  `,
  exercises: {
    bayes: {
      title: "Bayes: a fraud alert",
      task: String.raw`<p>1% of transactions are fraud. The model catches 99% of frauds (recall), and wrongly flags 5% of legitimate transactions. A transaction was flagged. What is the probability it really is fraud?</p>`,
      answer: 0.0099 / (0.0099 + 0.0495), tol: 0.01, placeholder: "e.g. 0.3",
      hint: String.raw`<p>Think of 10,000 transactions: how many frauds get flagged, and how many legitimate ones get flagged?</p>`,
      solution: String.raw`<p>Out of 10,000: 100 frauds, of which 99 are flagged. 9,900 legitimate, of which 495 are flagged.</p><p>\(P = \frac{99}{99+495} \approx 0.167\). Only one alert in six is real. That is the model's precision, and it is low even though the model is "accurate".</p>`,
    },
    mle: {
      title: "MLE of a Bernoulli",
      task: String.raw`<p>A user saw 40 recommendations and clicked 6. What is the MLE of their CTR?</p>`,
      answer: 0.15, tol: 0.001,
      solution: String.raw`<p>\(\hat p = 6/40 = 0.15\). Note: for a user who saw 2 and clicked 2, the MLE is 1.0, which is clearly exaggerated. MAP with a prior (for example a Beta, or simply smoothing: \((k+\alpha)/(n+\alpha+\beta)\)) fixes this for users with little data.</p>`,
    },
    entropy: {
      title: "Entropy",
      task: String.raw`<p>What is the entropy, in bits, of a uniform distribution over 8 outcomes?</p>`,
      answer: 3, tol: 0.001,
      solution: String.raw`<p>\(H = -\sum \frac18\log_2\frac18 = \log_2 8 = 3\) bits. A uniform distribution over \(K\) outcomes has the maximum entropy, \(\log_2 K\).</p>`,
    },
  },
  quiz: [
    { q: "What does a p-value of 0.03 mean?",
      o: ["There is a 3% chance the null hypothesis is true and there's no difference", "There is a 97% chance the new version really is better", "Assuming no difference, there's a 3% chance of a result this extreme or more", "The effect size is 3% relative to the control group"], a: 2,
      why: "A p-value is computed assuming H0 is true. It says nothing directly about the probability that H0 is true, nor about the effect size." },
    { q: "Minimizing MSE in regression is equivalent to MLE under which assumption?",
      o: ["Normal noise around the prediction", "Uniformly distributed noise", "Binary labels for every sample", "Independent, standardized features"], a: 0,
      why: String.raw`The log of a normal density is \(-\frac{(y-\hat y)^2}{2\sigma^2}\) + a constant. Maximizing it = minimizing the squared error.` },
    { q: "L2 regularization is equivalent to MAP with which prior on the weights?",
      o: ["Laplace", "Uniform", "Poisson", "Gaussian"], a: 3,
      why: String.raw`The \(\log\) of a Gaussian is \(-w^2/2\sigma^2\), a quadratic penalty. Laplace gives \(-|w|\), which is L1.` },
    { q: String.raw`\(X\) and \(Y\) have correlation 0. What must be true?`,
      o: ["They are statistically independent", "There is no linear relationship between them", "At least one of them is constant", "They have the same mean and variance"], a: 1,
      why: String.raw`Correlation only measures a linear relationship. \(Y = X^2\) with \(X\) symmetric around 0 gives correlation 0 and complete dependence.` },
    { q: "An A/B test checks 20 metrics, and one comes out significant at p<0.05. What is the problem?",
      o: ["No problem: each metric is tested separately against α=0.05", "Multiple testing: on average one in 20 is significant by chance", "You need to check more metrics so the result is stable", "p-values don't apply to A/B tests, only confidence intervals"], a: 1,
      why: "With 20 tests and α=0.05 you expect about 1 false positive. Fix it with Bonferroni or by defining one primary metric up front." },
    { q: "What does KL divergence measure?",
      o: ["How much q differs from p, as extra encoding cost", "The Euclidean distance between two vectors", "The variance of a distribution", "The correlation between two variables"], a: 0,
      why: String.raw`\(D_{KL}(p\|q) = H(p,q) - H(p)\): how many extra bits you pay when encoding \(p\) with a code built for \(q\). It is not symmetric, so it is not a true metric.` },
  ],
  open: [
    { q: "How would you design and analyze an A/B test for a new recommendation model?",
      a: String.raw`<ol class="tight"><li><b>A primary metric</b> fixed up front (for example CTR or revenue per user), plus guardrail metrics (latency, complaint rate).</li>
      <li><b>Unit of assignment</b>: the user, not the request, so the same user never sees both versions. A stable hash of user_id.</li>
      <li><b>Sample size</b> from a power analysis: the MDE (the smallest effect you care about), α=0.05, power=0.8. The test duration follows from that, at least one full week because of seasonality.</li>
      <li><b>Sanity checks</b>: SRM, an A/A test.</li>
      <li><b>Analysis</b>: a t-test or bootstrap on the difference, a confidence interval, and no peeking (or sequential testing if you must stop early). Check segments, careful about multiple testing.</li>
      <li>Before the A/B: <b>offline evaluation</b> and a shadow deployment to filter out bad models cheaply.</li></ol>` },
    { q: "Explain the difference between MLE and MAP, and when it matters.",
      a: String.raw`<p>MLE maximizes only the likelihood of the data. MAP adds a prior on the parameters, so it is equivalent to MLE with regularization (Gaussian prior = L2).</p>
      <p>It matters when there is <b>little data</b> relative to the number of parameters: MLE will overfit (a user who clicked 2 of 2 gets a 100% CTR), and MAP pulls the estimate toward the prior. With lots of data both converge to the same solution.</p>` },
    { q: "Why do we train classifiers with log-loss and not with accuracy?",
      a: String.raw`<p>Accuracy is a step function: a small change in the weights doesn't change it, so the gradient is zero almost everywhere and you can't run GD.</p>
      <p>Log-loss is differentiable, follows from MLE, and also penalizes <b>confidence</b>: predictions of 0.51 and 0.99 for the same positive example have very different losses. That gives you calibrated probabilities, which matter when you choose a threshold or compute expected profit.</p>` },
  ],
});

/* ---------- widget: base-rate / Bayes ---------- */
G.widget("bayes", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Bayes with natural frequencies</h3>
    <div class="sub">10,000 transactions. Each square is 25 transactions. Change the fraud rate and the model quality, and see how many alerts are real.</div>
    <div class="ctrl">
      <label>Fraud rate (prior) <input type="range" min="0.1" max="30" step="0.1" value="1"><output></output></label>
      <label>Recall (sensitivity) <input type="range" min="50" max="100" step="1" value="99"><output></output></label>
      <label>False positive rate <input type="range" min="0.1" max="20" step="0.1" value="5"><output></output></label>
    </div>
    <svg viewBox="0 0 400 168" role="img" aria-label="A grid of 400 squares colored by outcome"></svg>
    <div class="stats">
      <div class="stat"><b data-s="tp"></b><small>Frauds caught (TP)</small></div>
      <div class="stat"><b data-s="fp"></b><small>False alarms (FP)</small></div>
      <div class="stat"><b data-s="post"></b><small>P(fraud | alert)</small></div>
    </div>
    <div class="legend" style="display:flex;gap:14px;flex-wrap:wrap;font-size:13.5px;margin-top:8px;color:var(--ink-soft)">
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--ok)"></i> TP</span>
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--bad)"></i> FP</span>
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--warm)"></i> Missed fraud (FN)</span>
      <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--line)"></i> Legitimate, not flagged</span>
    </div>`;
  const ins = [...el.querySelectorAll("input")];
  const svg = el.querySelector("svg");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  function draw() {
    const [prev, sens, fpr] = ins.map(i => +i.value / 100);
    ins.forEach(i => i.nextElementSibling.textContent = (+i.value) + "%");
    const N = 10000;
    const pos = N * prev, tp = pos * sens, fn = pos - tp, fp = (N - pos) * fpr;
    const cells = 400, per = N / cells;
    const nTP = Math.round(tp / per), nFN = Math.round(fn / per), nFP = Math.round(fp / per);
    let h = "";
    for (let i = 0; i < cells; i++) {
      const col = i < nTP ? "var(--ok)" : i < nTP + nFN ? "var(--warm)" : i < nTP + nFN + nFP ? "var(--bad)" : "var(--line)";
      const r = Math.floor(i / 25), c = i % 25;
      h += `<rect x="${16 * c + 1}" y="${r * 10.5 + 1}" width="14" height="8.5" rx="2" fill="${col}"/>`;
    }
    svg.innerHTML = h;
    q("tp").textContent = Math.round(tp).toLocaleString("en-US");
    q("fp").textContent = Math.round(fp).toLocaleString("en-US");
    q("post").textContent = (tp / (tp + fp) * 100).toFixed(1) + "%";
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
