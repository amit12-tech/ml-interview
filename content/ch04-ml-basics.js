/* Chapter 4: ML fundamentals */
G.chapter({
  id: "basics",
  group: "ml",
  title: "Machine Learning Fundamentals",
  sub: "Bias-variance, overfitting, regularization, cross-validation, data leakage and features",
  main: true,
  intro: String.raw`The questions in this chapter come up in almost every ML interview, including for roles that are mostly engineering. They check whether you understand <b>why</b> a model fails, not just how to call <code>fit()</code>.`,
  html: String.raw`
  <h2>Types of learning</h2>
  <div class="table-wrap"><table>
    <thead><tr><th>Type</th><th>Labels?</th><th>Examples</th></tr></thead>
    <tbody>
      <tr><td><b>Supervised</b></td><td>Yes</td><td>classification (spam or not), regression (house price), ranking</td></tr>
      <tr><td><b>Unsupervised</b></td><td>No</td><td>clustering, dimensionality reduction, anomaly detection</td></tr>
      <tr><td><b>Self-supervised</b></td><td>The label is created from the data itself</td><td>an LLM predicting the next token, BERT filling in a masked word, contrastive learning</td></tr>
      <tr><td><b>Reinforcement</b></td><td>A reward, not a label</td><td>games, robotics, RLHF for LLMs, bandits for recommendations</td></tr>
    </tbody>
  </table></div>

  <h2>Train / validation / test</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Train</b>: the model learns its weights on it.</li>
      <li><b>Validation</b>: used to choose hyperparameters, architecture and threshold, and for early stopping.</li>
      <li><b>Test</b>: touched <b>once</b> at the end, to report performance. If you picked a model based on the test set, it has become a validation set and its number is too optimistic.</li>
    </ul>
    <div class="note trap"><b>Trap:</b> with time-dependent data (sales, fraud, clicks) you <b>don't shuffle</b> randomly. Train on the past and test on the future, otherwise the model "sees the future" and production performance will disappoint.</div>
  </div>

  <h2>The bias-variance tradeoff</h2>
  <div class="concept">
    <div class="math">\[ E\big[(y - \hat f(x))^2\big] = \underbrace{\mathrm{Bias}[\hat f(x)]^2}_{\text{model too simple}} + \underbrace{\mathrm{Var}[\hat f(x)]}_{\text{too sensitive to the data}} + \underbrace{\sigma^2}_{\text{irreducible noise}} \]</div>
    <div class="table-wrap"><table>
      <thead><tr><th></th><th>High bias (underfitting)</th><th>High variance (overfitting)</th></tr></thead>
      <tbody>
        <tr><td><b>Symptom</b></td><td>High error on both train and validation</td><td>Excellent train, poor validation. A big gap</td></tr>
        <tr><td><b>What helps</b></td><td>A more complex model, more features, less regularization, longer training</td><td>More data, regularization, a simpler model, dropout, early stopping, augmentation, ensembles (bagging)</td></tr>
        <tr><td><b>What won't help</b></td><td>More data of the same kind</td><td>A bigger model (usually)</td></tr>
      </tbody>
    </table></div>
    <div class="note analogy"><b>Analogy:</b> a student who memorizes the solutions to past exams (high variance) versus a student who learned one formula for everything (high bias). The first fails on a new question; the second fails on every question the formula doesn't fit.</div>
    <div class="note ee"><b>From your EE degree:</b> overfitting is like a filter with too wide a bandwidth: it "fits" the noise too. Regularization is a low-pass filter on model complexity.</div>
  </div>

  <div data-widget="poly"></div>
  <div data-ex="bv"></div>

  <div class="concept">
    <h3>Learning curves</h3>
    <p>A plot of train and validation error as a function of <b>the amount of data</b>. If both curves have converged to a high value, more data won't help (bias). If there is a gap that is still closing, more data will help (variance). This is the best answer to "should we invest in labeling more data?".</p>
    <p><b>Double descent:</b> in very deep networks, past the overfitting point, making the model even bigger sometimes <b>lowers</b> the test error again. This is part of why huge models work. Good to know, not required.</p>
  </div>

  <h2>Regularization</h2>
  <div class="concept">
    <div class="math">\[ \text{Ridge (L2)}: \; L + \lambda\|w\|_2^2 \qquad \text{Lasso (L1)}: \; L + \lambda\|w\|_1 \qquad \text{Elastic Net}: \text{both} \]</div>
    <ul class="tight">
      <li><b>L2</b> shrinks all weights gradually; none become zero. Good when many features each contribute a little, and with correlated features.</li>
      <li><b>L1</b> drives weights to zero ⇒ automatic <b>feature selection</b>. Geometrically: the L1 "diamond" touches the contour lines at its corners, where some coordinates are zero.</li>
      <li><b>Dropout</b>: randomly switch off neurons during training. Like training an ensemble of networks. At inference it is turned off (<code>model.eval()</code>!).</li>
      <li><b>Early stopping</b>: stop when the validation loss stops improving.</li>
      <li><b>Data augmentation</b>: rotations, crops, noise, back-translation. "More data" for free.</li>
    </ul>
    <div class="note trap"><b>Trap:</b> regularization is scale-sensitive. Without normalization, a single \(\lambda\) penalizes a small-scale feature (which needs a large weight) far more than a large-scale one.</div>
  </div>

  <h2>Cross-validation</h2>
  <div class="concept">
    <p><b>K-Fold</b>: split into \(K\) parts and train \(K\) times, each time with a different part as validation, then average. It gives a more stable estimate and uses all the data. \(K=5\) or \(10\) are common.</p>
    <ul class="tight">
      <li><b>Stratified</b>: keeps the class ratio in every fold. A must with imbalanced data.</li>
      <li><b>Group K-Fold</b>: all samples of the same user/patient in the same fold, otherwise the model learns to recognize the user and not the phenomenon.</li>
      <li><b>Time series split</b>: an expanding window, with validation always after train in time.</li>
    </ul>
  </div>
  <div data-ex="kfold"></div>

  <h2>Data leakage: the silent bug</h2>
  <div class="concept">
    <p>Leakage = information that won't be available at prediction time in production "leaks" into training. The result: amazing offline performance and failure in production. A warning sign: an AUC of 0.99 on a hard problem.</p>
    <ul class="tight">
      <li><b>Target leakage</b>: a feature derived from the label. For example "cancellation reason" in a model that predicts cancellation.</li>
      <li><b>Preprocessing leakage</b>: computing the mean/std for normalization, or imputation, on <b>all</b> the data before the split. You must <code>fit</code> on train only (in sklearn: <code>Pipeline</code>).</li>
      <li><b>Temporal leakage</b>: features computed with data from after the prediction moment. For example "purchases this month" when the prediction is made mid-month. The fix: <b>point-in-time correct joins</b>.</li>
      <li><b>Duplicates</b>: the same (or nearly the same) example in both train and test.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> when you describe a project, mentioning that you checked for leakage is a sign of maturity. As a Full Stack developer, think of it like a race condition: you don't see it in testing, only in production.</div>
  </div>

  <h2>Feature engineering</h2>
  <div class="concept">
    <div class="table-wrap"><table>
      <thead><tr><th>Data type</th><th>Common treatment</th></tr></thead>
      <tbody>
        <tr><td>Numeric on different scales</td><td>StandardScaler (mean 0, std 1) or MinMax. Important for kNN, SVMs, neural networks and regularization. <b>Not</b> needed for trees.</td></tr>
        <tr><td>Numeric with a long tail (income, counts)</td><td>\(\log(1+x)\), or binning</td></tr>
        <tr><td>Categorical, few values</td><td>One-hot</td></tr>
        <tr><td>Categorical, many values (user_id, zip)</td><td>Target encoding (with CV to avoid leakage), the hashing trick, or a learned embedding</td></tr>
        <tr><td>Missing values</td><td>Imputation (median/mean) plus a binary "was missing" column. Sometimes the missingness itself is informative.</td></tr>
        <tr><td>Time</td><td>Hour, day of week, holiday; cyclical encoding with sin/cos; "time since the last event"</td></tr>
        <tr><td>Text</td><td>TF-IDF as a baseline, embeddings from a pretrained model</td></tr>
      </tbody>
    </table></div>
  </div>

  <h2>Imbalanced data</h2>
  <div class="concept">
    <p>When 99.9% of the examples are negative, a model that always says "no" gets 99.9% accuracy and is worth nothing.</p>
    <ul class="tight">
      <li><b>The right metrics</b>: precision, recall, PR-AUC (see Evaluation Metrics).</li>
      <li><b>Class weights</b>: penalize mistakes on the minority more. <code>class_weight="balanced"</code>.</li>
      <li><b>Resampling</b>: undersample the majority, oversample the minority, SMOTE. On train only!</li>
      <li><b>Threshold tuning</b>: choose the threshold by the business cost of FP versus FN, not 0.5 by default.</li>
      <li>If you undersampled, the probabilities the model returns are no longer calibrated. You need to correct them or run calibration.</li>
    </ul>
  </div>

  <div class="concept">
    <h3>The curse of dimensionality</h3>
    <p>The more dimensions, the farther apart the points get and the more all distances look alike. kNN and clustering suffer first. You need an exponentially growing amount of data to "fill" the space. Fixes: feature selection, PCA, embeddings.</p>
  </div>
  `,
  exercises: {
    bv: {
      title: "Error decomposition",
      task: String.raw`<p>A model has a bias of 0.3, a variance of 0.05, and noise in the data \(\sigma^2 = 0.1\). What is the expected MSE?</p>`,
      answer: 0.24, tol: 0.001,
      hint: String.raw`<p>Note that the bias is squared in the formula.</p>`,
      solution: String.raw`<p>\(0.3^2 + 0.05 + 0.1 = 0.09 + 0.05 + 0.1 = 0.24\). Even a perfect model can't go below 0.1.</p>`,
    },
    kfold: {
      title: "K-Fold",
      task: String.raw`<p>5-fold CV on 2,000 samples. How many samples is each of the 5 models trained on?</p>`,
      answer: 1600, tol: 0, placeholder: "number",
      solution: String.raw`<p>Each fold is 400 samples. Each model trains on 4 folds = 1,600 and is tested on 400. Every sample is used for validation exactly once.</p>`,
    },
  },
  quiz: [
    { q: "Train error: 2%. Validation error: 25%. What is going on?",
      o: ["Underfitting", "Overfitting (high variance)", "The model is perfect", "A learning rate problem"], a: 1,
      why: "A big gap between train and validation is the classic sign of overfitting. Fixes: regularization, more data, a simpler model." },
    { q: "Train and validation error are both 30%, and close to each other. What will help?",
      o: ["More data of the same kind", "More dropout", "A more complex model or better features", "Stopping earlier"], a: 2,
      why: "High error on both = high bias (underfitting). The model isn't strong enough. More data won't help, and regularization will only make it worse." },
    { q: "Which regularization tends to zero out weights completely?",
      o: ["L2 (Ridge)", "Dropout", "Batch Normalization", "L1 (Lasso)"], a: 3,
      why: "L1 has 'corners' on the axes, and that is where the optimum tends to land. That is why it does feature selection." },
    { q: "You scaled all the data with StandardScaler and then split into train/test. What is the problem?",
      o: ["Data leakage: the mean and std were computed using the test set too", "No problem, since scaling doesn't depend on the labels", "StandardScaler doesn't work on new test data", "You need MinMax, because StandardScaler assumes normality"], a: 0,
      why: "Test statistics leaked into training. Fit on train only and transform the rest. An sklearn Pipeline does this correctly." },
    { q: "A churn model gets AUC=0.99. One feature is 'customer service contacts in the last month'. What do you check first?",
      o: ["Make the model bigger, since a high AUC shows it has capacity", "Whether the feature covers a period after the prediction moment", "Add dropout to avoid overfitting on that feature", "Switch to accuracy, because AUC doesn't suit churn"], a: 1,
      why: "Performance that is too good on a hard problem is a red flag for leakage. A customer who has already decided to leave calls to cancel, and that 'reveals' the label." },
    { q: "You have patient data with several records per patient. How do you do CV?",
      o: ["Regular K-Fold with shuffling", "Leave-one-out", "Group K-Fold by patient ID", "No CV, just train/test"], a: 2,
      why: "Otherwise records of the same patient end up in both train and validation, and the model learns to recognize patients instead of the disease." },
  ],
  open: [
    { q: "Explain the bias-variance tradeoff and how you diagnose it in practice.",
      a: String.raw`<p>A model's error decomposes into bias² (overly simple assumptions), variance (sensitivity to the specific data sample) and irreducible noise. A more complex model lowers bias and raises variance.</p>
      <p><b>Diagnosis:</b> compare train error to validation error, and to "human" error or a baseline. High train error ⇒ bias. A big gap ⇒ variance. Learning curves help decide whether more data will pay off.</p>
      <p><b>Treatment:</b> bias ⇒ a stronger model, features, less regularization. Variance ⇒ data, regularization, ensembles, augmentation.</p>` },
    { q: "Give examples of data leakage you have seen or know of, and how to prevent them.",
      a: String.raw`<ul class="tight"><li>Normalization/imputation on the whole dataset before the split ⇒ a Pipeline that fits on train only.</li>
      <li>Target encoding without CV ⇒ out-of-fold encoding.</li>
      <li>Features with information from the future ⇒ point-in-time joins, a feature store with timestamps, a time-based split.</li>
      <li>The same user in train and test ⇒ a group split.</li>
      <li>Duplicates ⇒ dedup before the split.</li></ul>
      <p>And in general: ask of every feature, "is this value known at the moment the model has to predict in production?".</p>` },
    { q: "You have 1% positive examples. How do you approach the problem?",
      a: String.raw`<p>Metrics first: not accuracy, but precision/recall/PR-AUC, and understand the business cost of FP versus FN.</p>
      <p>Then: a baseline with class weights; try undersampling the negatives (it also speeds up training) or oversampling; models that cope well (gradient boosting with <code>scale_pos_weight</code>); pick the threshold from the PR curve and the business cost; and check that the split is stratified.</p>
      <p>If you need real probabilities (for pricing, for example), calibrate after resampling.</p>` },
  ],
});

/* ---------- widget: polynomial fit, train vs test error ---------- */
G.widget("poly", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Live overfitting</h3>
    <div class="sub">12 training points (blue) from a true curve plus noise, fitted with a polynomial. The gray points are the test set. Raise the degree and see when the test error starts to suffer, then add regularization.</div>
    <svg viewBox="0 0 400 230" role="img" aria-label="A polynomial fitted to points"></svg>
    <div class="ctrl">
      <label>Polynomial degree <input type="range" min="1" max="11" step="1" value="3"><output></output></label>
      <label>Regularization \(\log_{10}\lambda\) <input type="range" min="-8" max="1" step="0.5" value="-8"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="tr"></b><small>Train MSE</small></div>
      <div class="stat"><b data-s="te"></b><small>Test MSE</small></div>
      <div class="stat"><b data-s="w"></b><small>\(\|w\|\)</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const ins = [...el.querySelectorAll("input")];
  const svg = el.querySelector("svg");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gauss = () => { const u = Math.max(rnd(), 1e-9), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const f = (x) => Math.sin(2.6 * x) * 0.8 + 0.3 * x;
  const train = Array.from({ length: 12 }, (_, i) => { const x = -1 + 2 * (i + 0.5) / 12 + (rnd() - 0.5) * 0.08; return [x, f(x) + 0.22 * gauss()]; });
  const test = Array.from({ length: 60 }, () => { const x = -1 + 2 * rnd(); return [x, f(x) + 0.22 * gauss()]; });
  function fit(deg, lam) {
    const d = deg + 1;
    const A = Array.from({ length: d }, () => new Array(d).fill(0));
    const b = new Array(d).fill(0);
    for (const [x, y] of train) {
      const p = Array.from({ length: d }, (_, k) => x ** k);
      for (let i = 0; i < d; i++) { b[i] += p[i] * y; for (let j = 0; j < d; j++) A[i][j] += p[i] * p[j]; }
    }
    for (let i = 1; i < d; i++) A[i][i] += lam * train.length;
    for (let i = 0; i < d; i++) A[i][i] += 1e-10;
    // Gaussian elimination with partial pivoting
    for (let c = 0; c < d; c++) {
      let piv = c;
      for (let r = c + 1; r < d; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
      for (let r = c + 1; r < d; r++) { const m = A[r][c] / A[c][c]; for (let k = c; k < d; k++) A[r][k] -= m * A[c][k]; b[r] -= m * b[c]; }
    }
    const w = new Array(d).fill(0);
    for (let i = d - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < d; k++) s -= A[i][k] * w[k]; w[i] = s / A[i][i]; }
    return w;
  }
  const pred = (w, x) => w.reduce((s, c, k) => s + c * x ** k, 0);
  const mse = (w, pts) => pts.reduce((s, [x, y]) => s + (pred(w, x) - y) ** 2, 0) / pts.length;
  function draw() {
    const deg = +ins[0].value, ll = +ins[1].value;
    ins[0].nextElementSibling.textContent = deg;
    ins[1].nextElementSibling.textContent = ll <= -8 ? "0" : "1e" + ll;
    const lam = ll <= -8 ? 0 : 10 ** ll;
    const w = fit(deg, lam);
    const X = (x) => 20 + (x + 1) / 2 * 360, Y = (y) => 115 - y * 70;
    const clipY = (y) => Math.max(-1.6, Math.min(1.6, y));
    let h = "";
    let truth = "", curve = "";
    for (let i = 0; i <= 160; i++) { const x = -1 + 2 * i / 160; truth += `${X(x).toFixed(1)},${Y(f(x)).toFixed(1)} `; curve += `${X(x).toFixed(1)},${Y(clipY(pred(w, x))).toFixed(1)} `; }
    h += `<polyline points="${truth}" fill="none" stroke="var(--ok)" stroke-width="1.5" stroke-dasharray="5 4" opacity=".8"/>`;
    h += test.map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.4" fill="var(--ink-soft)" opacity=".45"/>`).join("");
    h += `<polyline points="${curve}" fill="none" stroke="var(--warm)" stroke-width="2.6"/>`;
    h += train.map(([x, y]) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4" fill="var(--accent)"/>`).join("");
    svg.innerHTML = h;
    const tr = mse(w, train), te = mse(w, test);
    q("tr").textContent = tr.toFixed(3);
    q("te").textContent = te > 99 ? ">99" : te.toFixed(3);
    q("w").textContent = Math.hypot(...w.slice(1)) > 999 ? ">999" : Math.hypot(...w.slice(1)).toFixed(1);
    q("msg").textContent = te > 0.12 && tr > 0.08
      ? "Underfitting: both train and test are poor. The model is too simple (bias)."
      : te > tr * 2.2 && te > 0.09
        ? "Overfitting: train is almost perfect, test is getting worse and the weights blow up. Try raising λ."
        : "A good balance: the orange line is close to the true curve (dashed green).";
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
