/* Chapter 5: Classic algorithms */
G.chapter({
  id: "algos",
  group: "ml",
  title: "Classic Algorithms",
  sub: "Linear and logistic regression, trees, Random Forest, gradient boosting, SVM, kNN, K-Means",
  intro: String.raw`You don't need to remember every formula. You need to explain each algorithm in one sentence: its assumptions, when it works and when it doesn't. And for tabular data, know why gradient boosting is usually the answer.`,
  html: String.raw`
  <h2>Linear models</h2>
  <div class="concept">
    <h3>Linear Regression</h3>
    <div class="math">\[ \hat y = w^Tx + b \qquad L = \frac1n\sum_i (y_i - \hat y_i)^2 \]</div>
    <p>Assumptions: a linear relationship, independent errors with constant variance (homoscedasticity), no severe multicollinearity. The big advantage: <b>interpretability</b>. Each coefficient says how much \(y\) changes when the feature goes up by 1, with everything else held constant.</p>
    <p>Non-linear relationships? You can add features like \(x^2\) or \(\log x\). The model is still "linear" in its parameters.</p>
  </div>
  <div class="concept">
    <h3>Logistic Regression</h3>
    <div class="math">\[ P(y=1\mid x) = \sigma(w^Tx+b) = \frac{1}{1+e^{-(w^Tx+b)}} \qquad \log\frac{p}{1-p} = w^Tx + b \]</div>
    <p>Despite the name, it is a <b>classification</b> model. It is linear in the log-odds, so its decision boundary is a straight line (a hyperplane). Each coefficient \(w_j\) means the odds are multiplied by \(e^{w_j}\) when the feature goes up by 1. Trained with log-loss, convex, fast, and gives fairly well-calibrated probabilities. An excellent baseline for any classification problem.</p>
    <p>For multiple classes: <b>softmax regression</b> (multinomial).</p>
  </div>
  <div data-ex="logit"></div>

  <h2>kNN</h2>
  <div class="concept">
    <p>No training: keep all the data. At prediction time, find the \(k\) nearest neighbors and take a majority vote (or an average). Small \(k\) = high variance; large \(k\) = high bias.</p>
    <p>Downsides: slow at prediction time (\(O(n)\) without an index), sensitive to scale (normalization is a must) and to the curse of dimensionality. In practice the idea lives on today as <b>vector search</b> over embeddings.</p>
  </div>

  <h2>Decision trees</h2>
  <div class="concept">
    <h3>Decision Tree</h3>
    <p>At each node, pick a feature and a threshold that split the data into two groups that are as "pure" as possible. Choose the split that maximizes the drop in impurity:</p>
    <div class="math">\[ \text{Gini} = 1 - \sum_k p_k^2 \qquad \text{Entropy} = -\sum_k p_k\log_2 p_k \]</div>
    <p>For regression: minimize the variance on each side.</p>
    <ul class="tight">
      <li>✅ Interpretable, no normalization needed, handles non-linear relationships and interactions, copes with categorical and missing features.</li>
      <li>❌ A deep tree overfits badly (high variance). Fixes: max_depth, min_samples_leaf, pruning. Or: many trees.</li>
    </ul>
  </div>
  <div data-ex="gini"></div>

  <div class="concept">
    <h3>Random Forest <span class="en">· Bagging</span></h3>
    <p>Train many deep trees, each on a <b>bootstrap sample</b> (sampling with replacement) and with a <b>random subset of features</b> at each split, then average. Averaging lowers variance; the randomness in the splits reduces the correlation between trees, which is what makes averaging work.</p>
    <p>Bonus: the <b>OOB error</b>. Each tree never saw about 37% of the samples, so you can evaluate on them without a validation set.</p>
  </div>
  <div data-ex="bag"></div>

  <div class="concept">
    <h3>Gradient Boosting <span class="en">· XGBoost, LightGBM, CatBoost</span></h3>
    <p>Train <b>shallow</b> trees one after another. Each new tree learns to correct the errors (more precisely, the negative gradient of the loss, which for MSE is exactly the residuals) of everything before it:</p>
    <div class="math">\[ F_m(x) = F_{m-1}(x) + \eta\,h_m(x) \]</div>
    <p>Boosting mainly lowers <b>bias</b>. The main hyperparameters: the number of trees + the learning rate (they are coupled: a small LR needs more trees), depth, subsample, regularization. Use early stopping on a validation set.</p>
    <div class="note interview"><b>In the interview:</b> "Which model for tabular data?" Almost always GBDT (LightGBM/XGBoost) as a strong baseline. Deep networks win on text, images, audio and sequences, but on tables GBDT still leads in most cases, is faster and needs less tuning.</div>
  </div>

  <div class="table-wrap"><table>
    <thead><tr><th></th><th>Bagging (Random Forest)</th><th>Boosting (GBDT)</th></tr></thead>
    <tbody>
      <tr><td><b>Training</b></td><td>In parallel, independent trees</td><td>Sequential, each tree depends on the previous ones</td></tr>
      <tr><td><b>Trees</b></td><td>Deep (high variance, low bias)</td><td>Shallow (weak learners)</td></tr>
      <tr><td><b>Mainly reduces</b></td><td>Variance</td><td>Bias</td></tr>
      <tr><td><b>Overfitting</b></td><td>Very robust; more trees don't hurt</td><td>Can overfit with too many trees</td></tr>
      <tr><td><b>Tuning</b></td><td>Mostly works out of the box</td><td>Needs more tuning, and usually wins</td></tr>
    </tbody>
  </table></div>

  <h2>SVM</h2>
  <div class="concept">
    <p>Looks for the separator with the largest <b>margin</b> between the classes. Only the points near the boundary (the support vectors) determine it. \(C\) sets how many mistakes are allowed (soft margin): large \(C\) = fewer training mistakes, more overfitting.</p>
    <p><b>The kernel trick</b>: compute dot products in a high-dimensional space without actually going there (RBF, polynomial), which gives a non-linear boundary. It was the king of ML before deep learning; today it is less common, because it doesn't scale well to millions of samples (\(O(n^2)\) to \(O(n^3)\)).</p>
  </div>

  <h2>Unsupervised: clustering</h2>
  <div class="concept">
    <h3>K-Means</h3>
    <ol class="tight">
      <li>Pick \(K\) initial centers (preferably with <b>k-means++</b>: spread-out centers).</li>
      <li><b>Assign:</b> each point to its nearest center.</li>
      <li><b>Update:</b> each center moves to the mean of its points.</li>
      <li>Repeat until nothing changes. Convergence is guaranteed, but to a local minimum, so you run it several times.</li>
    </ol>
    <p>Assumes "round" clusters of similar size. Choosing \(K\): the elbow method, the silhouette score, or the business need.</p>
  </div>
  <div data-widget="kmeans"></div>
  <div class="concept">
    <h3>Alternatives</h3>
    <ul class="tight">
      <li><b>DBSCAN</b>: density-based. Finds clusters of any shape, flags outliers, needs no \(K\). Sensitive to the choice of \(\varepsilon\).</li>
      <li><b>Hierarchical</b>: builds a tree (dendrogram) of merges. Good for understanding structure, doesn't scale well.</li>
      <li><b>GMM</b>: a "soft" version of K-Means. Each point gets a probability for every cluster; clusters are elliptical. Trained with EM.</li>
      <li><b>Anomaly detection</b>: Isolation Forest (an outlier gets isolated in fewer splits), autoencoders (high reconstruction error).</li>
    </ul>
  </div>

  <h2>What to choose when</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>Situation</th><th>A good starting point</th></tr></thead>
    <tbody>
      <tr><td>Tabular, you want performance</td><td>LightGBM / XGBoost</td></tr>
      <tr><td>You need interpretability or regulatory sign-off</td><td>Logistic/linear regression, a shallow tree, GBDT + SHAP</td></tr>
      <tr><td>Little data</td><td>A regularized linear model, Naive Bayes</td></tr>
      <tr><td>Text, images, audio</td><td>A pretrained model (Transformer/CNN) + fine-tuning or embeddings</td></tr>
      <tr><td>Microsecond latency</td><td>A linear model, a small tree</td></tr>
      <tr><td>No labels</td><td>K-Means/DBSCAN, Isolation Forest, embeddings + clustering</td></tr>
    </tbody>
  </table></div>
  <div class="note interview"><b>In the interview:</b> always start from a simple baseline (a mean, a business rule, logistic regression) and only then add complexity. Interviewers like to hear "I would start with X so I have a number to compare against".</div>
  `,
  exercises: {
    logit: {
      title: "Logistic regression",
      task: String.raw`<p>For a model, \(w^Tx + b = \ln 3\). What is \(P(y=1\mid x)\)?</p>`,
      answer: 0.75, tol: 0.001,
      hint: String.raw`<p>\(\sigma(z) = \frac{1}{1+e^{-z}}\), and \(e^{-\ln 3} = 1/3\).</p>`,
      solution: String.raw`<p>\(\sigma(\ln 3) = \frac{1}{1+1/3} = 0.75\). Or via the odds: \(\log\frac{p}{1-p} = \ln 3\) ⇒ odds = 3 ⇒ \(p = 3/4\).</p>`,
    },
    gini: {
      title: "Gini impurity",
      task: String.raw`<p>A node holds 4 positive and 6 negative samples. What is the Gini impurity?</p>`,
      answer: 0.48, tol: 0.001,
      solution: String.raw`<p>\(1 - (0.4^2 + 0.6^2) = 1 - 0.52 = 0.48\). A pure node = 0; the maximum for two classes = 0.5.</p>`,
    },
    bag: {
      title: "Why we average",
      task: String.raw`<p>There are 4 <b>independent</b> models, each with a prediction variance of 0.2. What is the variance of their average?</p>`,
      answer: 0.05, tol: 0.001,
      solution: String.raw`<p>\(\mathrm{Var}(\frac1n\sum X_i) = \sigma^2/n = 0.2/4 = 0.05\). In practice the trees are correlated (correlation \(\rho\)), and the variance is \(\rho\sigma^2 + \frac{1-\rho}{n}\sigma^2\). That is why Random Forest samples features: to lower \(\rho\).</p>`,
    },
  },
  quiz: [
    { q: "What is the main difference between Random Forest and gradient boosting?",
      o: ["RF uses deep trees and boosting uses small neural networks", "RF averages trees trained in parallel; boosting adds trees in sequence that fix errors", "Boosting trains trees in parallel, and RF trains them one after another", "RF mainly lowers bias, and boosting mainly lowers variance"], a: 1,
      why: "Bagging = parallel, averaging deep trees. Boosting = sequential, shallow trees that correct residuals." },
    { q: "Which model doesn't need feature normalization?",
      o: ["kNN", "SVM with RBF", "Decision tree", "Logistic regression with L2"], a: 2,
      why: "A tree looks for a threshold on each feature separately, and scale doesn't change the order of values. Distance-based or regularized models are scale-sensitive." },
    { q: "A feature's coefficient in logistic regression is 0.7. What does that mean?",
      o: ["The probability of positive rises by 0.7 when the feature rises by 1", "The feature accounts for 70% of the model's prediction", "The model's accuracy rises by 70% thanks to the feature", String.raw`The odds are multiplied by \(e^{0.7}\approx2\) when the feature rises by 1`], a: 3,
      why: "The model is linear in the log-odds. A rise of 1 in the feature adds 0.7 to the log-odds, which multiplies the odds by e^0.7." },
    { q: "K-Means converges to different results on every run. Why?",
      o: ["It converges to a local minimum that depends on the initialization", "There is a bug", "K-Means is inherently non-deterministic even with the same init", "Because of normalization"], a: 0,
      why: "The objective is not convex. The fix: k-means++ and several initializations (n_init), keeping the best." },
    { q: "Which algorithm best suits finding irregularly shaped clusters and spotting outliers?",
      o: ["K-Means", "DBSCAN", "Linear regression", "PCA"], a: 1,
      why: "DBSCAN works by density, assumes no shape, and labels points that belong to no dense region as noise." },
    { q: "In gradient boosting with MSE, what is each new tree trained on?",
      o: ["The original labels", "A random sample of features", "The residuals of the model so far", "The average of all the trees"], a: 2,
      why: "The residuals are the negative gradient of MSE. Hence the name: gradient descent in function space." },
  ],
  open: [
    { q: "Explain how gradient boosting works and which hyperparameters matter.",
      a: String.raw`<p>Start from a constant prediction (the mean, for example). In each round, compute the gradient of the loss with respect to the current prediction (for MSE: the residuals), train a shallow tree to predict it, and add it to the model times the learning rate. The final prediction is the sum of all the trees.</p>
      <p><b>Hyperparameters:</b> n_estimators and learning_rate (a trade-off; early stopping sets the number), max_depth or num_leaves (how complex the interactions are), subsample and colsample (randomness against overfitting), min_child_weight, and L1/L2 regularization on leaf values.</p>
      <p>XGBoost adds the second derivative and regularization; LightGBM grows trees leaf-wise with histogram binning, so it is very fast; CatBoost handles categorical features well.</p>` },
    { q: "You need to explain to a product manager why the model rejected a loan application. How?",
      a: String.raw`<p>If possible, a transparent model from the start (logistic regression or a scorecard), especially in a regulated domain.</p>
      <p>With GBDT or a neural network: <b>SHAP values</b> give each feature its contribution to the specific prediction (a local explanation), and global feature importance summarizes the model. You can also use a counterfactual: "if the income had been X higher, the application would have been approved".</p>
      <p>An important caveat: SHAP explains <b>the model</b>, not causality in the world. And check fairness: that features aren't acting as a proxy for protected attributes.</p>` },
  ],
});

/* ---------- widget: K-Means step by step ---------- */
G.widget("kmeans", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>K-Means step by step</h3>
    <div class="sub">Press "Step" to alternate between assigning points and updating centers. Try a K other than 3, and re-initialize a few times: sometimes you'll get stuck in a local minimum.</div>
    <svg viewBox="0 0 400 240" role="img" aria-label="Points and cluster centers"></svg>
    <div class="ctrl">
      <label>K <input type="range" min="2" max="6" step="1" value="3"><output></output></label>
      <span class="btn-row start" style="flex:1 1 auto">
        <button type="button" class="btn primary small" data-a="step">Step</button>
        <button type="button" class="btn ghost small" data-a="run">Run to convergence</button>
        <button type="button" class="btn ghost small" data-a="init">New init</button>
      </span>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="it"></b><small>Iteration</small></div>
      <div class="stat"><b data-s="phase"></b><small>Next phase</small></div>
      <div class="stat"><b data-s="inertia"></b><small>Inertia (sum of squared distances)</small></div>
    </div>`;
  const svg = el.querySelector("svg");
  const kIn = el.querySelector("input");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const COLS = ["var(--accent)", "var(--warm)", "var(--ok)", "var(--bad)", "var(--cool)", "var(--ink)"];
  let seed = 3;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = () => { const u = Math.max(rnd(), 1e-9), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const blobs = [[100, 70, 22], [290, 80, 28], [190, 175, 25]];
  const pts = [];
  blobs.forEach(([x, y, s]) => { for (let i = 0; i < 45; i++) pts.push([x + g() * s, y + g() * s * 0.8]); });
  let C = [], assign = [], it = 0, nextAssign = true, done = false;
  function init() {
    const K = +kIn.value;
    kIn.nextElementSibling.textContent = K;
    C = Array.from({ length: K }, () => [20 + rnd() * 360, 20 + rnd() * 200]);
    assign = pts.map(() => -1); it = 0; nextAssign = true; done = false;
    draw();
  }
  function step() {
    if (done) return;
    if (nextAssign) {
      const old = assign.join();
      assign = pts.map(([x, y]) => { let b = 0, bd = Infinity; C.forEach(([cx, cy], k) => { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; b = k; } }); return b; });
      if (assign.join() === old) done = true;
      it++;
    } else {
      C = C.map((c, k) => { const m = pts.filter((_, i) => assign[i] === k); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : c; });
    }
    nextAssign = !nextAssign;
    draw();
  }
  function draw() {
    let h = pts.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${assign[i] < 0 ? "var(--ink-soft)" : COLS[assign[i]]}" opacity="${assign[i] < 0 ? .5 : .8}"/>`).join("");
    h += C.map(([x, y], k) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle r="9" fill="var(--card)" stroke="${COLS[k]}" stroke-width="3"/><path d="M-4 -4L4 4M4 -4L-4 4" stroke="${COLS[k]}" stroke-width="2.5"/></g>`).join("");
    svg.innerHTML = h;
    const inertia = assign[0] < 0 ? "–" : Math.round(pts.reduce((s, [x, y], i) => s + (x - C[assign[i]][0]) ** 2 + (y - C[assign[i]][1]) ** 2, 0) / 100).toLocaleString("en-US");
    q("it").textContent = it;
    q("phase").textContent = done ? "Converged ✓" : nextAssign ? "Assign points" : "Move centers";
    q("inertia").textContent = inertia;
  }
  el.querySelector('[data-a="step"]').addEventListener("click", step);
  el.querySelector('[data-a="run"]').addEventListener("click", () => { for (let i = 0; i < 100 && !done; i++) step(); });
  el.querySelector('[data-a="init"]').addEventListener("click", init);
  kIn.addEventListener("input", init);
  init();
});
