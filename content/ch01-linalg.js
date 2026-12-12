/* Chapter 1: Linear algebra for ML */
G.chapter({
  id: "linalg",
  group: "math",
  title: "Linear Algebra for ML",
  sub: "Vectors, dot products, matrices, eigenvalues, SVD and PCA",
  intro: String.raw`Every ML model is, in the end, matrix multiplication plus a little extra. This chapter refreshes what you learned in your degree, but from the ML point of view: what each concept <b>says</b> about the data, and why an interviewer cares.`,
  html: String.raw`
  <div class="note key"><b>Goal of this chapter:</b> be able to explain out loud what a dot product is, why we check shapes, and what PCA actually does. No theorem proving needed.</div>

  <h2>Vectors: a point, a direction, a representation</h2>
  <div class="concept">
    <h3>Vector</h3>
    <p>In ML a vector is simply <b>a list of numbers that describes one thing</b>: a user (age, number of purchases, time on site), a word (an embedding of 768 numbers), an image (all the pixels in one row). The number of entries is the <b>dimension</b>.</p>
    <div class="math">\[ x = (x_1, x_2, \dots, x_d) \in \mathbb{R}^d \]</div>
    <div class="note analogy"><b>From Full Stack:</b> it is like a JSON object with a fixed set of numeric fields, just without the names. The order is the contract.</div>
  </div>

  <div class="concept">
    <h3>Norm: "how long"</h3>
    <div class="math">\[ \|x\|_2 = \sqrt{\textstyle\sum_i x_i^2} \qquad \|x\|_1 = \textstyle\sum_i |x_i| \]</div>
    <ul class="tight">
      <li><b>L2</b> (Euclidean): the straight-line distance. The basis for Ridge regularization and weight decay.</li>
      <li><b>L1</b> (Manhattan): the sum of absolute values. The basis for Lasso, which drives weights to zero and therefore selects features.</li>
    </ul>
    <div class="note ee"><b>From your EE degree:</b> \(\|x\|_2^2\) is exactly the <b>energy</b> of a discrete signal. Same idea, different name.</div>
  </div>

  <h2>The dot product: the most important idea in this chapter</h2>
  <div class="concept">
    <h3>Dot product</h3>
    <div class="math">\[ a \cdot b = \sum_i a_i b_i = \|a\|\,\|b\|\cos\theta \]</div>
    <p>The two formulas are equal, and that is where its power comes from: it measures <b>how much two vectors point the same way</b>, multiplied by their sizes.</p>
    <ul class="tight">
      <li>\(\cos\theta = 1\): same direction. \(\cos\theta = 0\): orthogonal, "unrelated". \(\cos\theta = -1\): opposite.</li>
      <li><b>Cosine similarity</b> = the dot product after normalizing both vectors to length 1. This is how embeddings are compared in semantic search, RAG and recommender systems.</li>
      <li>A single neuron is \(w \cdot x + b\): a dot product between the input and the weights. <b>Attention</b> in a Transformer is dot products between queries and keys.</li>
    </ul>
    <div class="note interview"><b>In the interview:</b> "Why cosine and not Euclidean distance between embeddings?" Because cosine ignores length and focuses on direction. An embedding's length is sometimes driven by things like word frequency, while the direction is what encodes meaning. If all vectors are normalized to length 1, both measures give the same ranking.</div>
  </div>

  <div data-ex="dot"></div>

  <h2>Matrices: a linear transformation</h2>
  <div class="concept">
    <h3>What a matrix does</h3>
    <p>An \(m\times n\) matrix \(W\) is a <b>function</b> that takes a vector of length \(n\) and returns a vector of length \(m\): \(y = Wx\). It can rotate, stretch, project and change dimension. A layer in a neural network is exactly this, plus an activation function.</p>
    <h4>The shape rule (it will save you half your PyTorch bugs)</h4>
    <div class="math">\[ (m \times \color{#3355D6}{n})\,(\color{#3355D6}{n} \times p) = (m \times p) \]</div>
    <p>The inner dimensions must match, and the outer ones give the result. A batch of 32 samples with 128 features going through a layer of 64 neurons: \(X_{32\times128}\,W_{128\times64} = H_{32\times64}\).</p>
    <div class="note trap"><b>Trap:</b> matrix multiplication is <b>not</b> commutative: \(AB \ne BA\) in general. And \((AB)^T = B^T A^T\), in reverse order.</div>
  </div>

  <div data-ex="params"></div>

  <div class="concept">
    <h3>Recurring terms</h3>
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>Transpose \(A^T\)</dt><dd>Swap rows and columns.</dd>
      <dt>Identity \(I\)</dt><dd>Ones on the diagonal. \(AI = A\).</dd>
      <dt>Inverse \(A^{-1}\)</dt><dd>Exists only for a square matrix with \(\det \ne 0\). \(AA^{-1} = I\).</dd>
      <dt>Rank</dt><dd>The number of linearly independent columns. "How much real information the matrix holds".</dd>
      <dt>Orthogonal \(Q\)</dt><dd>\(Q^TQ = I\). A rotation or reflection with no stretching; it preserves lengths.</dd>
      <dt>Positive semi-definite</dt><dd>\(x^TAx \ge 0\) for every \(x\). Every covariance matrix is one.</dd>
    </dl>
  </div>

  <div class="concept">
    <h3>Linear regression as a linear algebra problem</h3>
    <p>We look for \(w\) such that \(Xw \approx y\). The closed-form solution (the Normal Equation):</p>
    <div class="math">\[ w^* = (X^TX)^{-1}X^Ty \]</div>
    <p>It exists only if \(X^TX\) is invertible. When features depend on each other (<b>multicollinearity</b>) it is nearly singular and the solution blows up. Ridge adds \(\lambda I\): \(w^* = (X^TX + \lambda I)^{-1}X^Ty\), which is always invertible.</p>
    <div class="note interview"><b>In the interview:</b> "Why not use the closed form when there are a million features?" Because inverting a \(d\times d\) matrix costs about \(O(d^3)\) and needs all the data in memory. Gradient descent works in batches and scales linearly.</div>
  </div>

  <h2>Eigenvalues and eigenvectors</h2>
  <div class="concept">
    <h3>Eigenvalues &amp; Eigenvectors</h3>
    <div class="math">\[ Av = \lambda v \]</div>
    <p>An eigenvector is a direction that \(A\) <b>does not rotate</b>, only stretches by \(\lambda\). You find them from \(\det(A - \lambda I) = 0\).</p>
    <ul class="tight">
      <li>For a symmetric matrix (like a covariance matrix) all eigenvalues are real and the eigenvectors are orthogonal to each other.</li>
      <li>\(\sum \lambda_i = \mathrm{trace}(A)\) and \(\prod \lambda_i = \det(A)\). Handy for a quick check.</li>
    </ul>
    <div class="note ee"><b>From your EE degree:</b> this is exactly what you did with systems \(\dot x = Ax\): the eigenvalues determine stability. The same idea shows up in RNNs: if the largest eigenvalue of the weight matrix is above 1, gradients explode; if it is below 1, they vanish.</div>
  </div>

  <div data-ex="eig"></div>

  <h2>SVD and PCA</h2>
  <div class="concept">
    <h3>SVD <span class="en">· Singular Value Decomposition</span></h3>
    <div class="math">\[ A = U\Sigma V^T \]</div>
    <p><b>Every</b> matrix (even a non-square one) decomposes into a rotation, a stretch along the axes, and another rotation. The singular values in \(\Sigma\) are sorted from largest to smallest. Keeping only the \(k\) largest gives <b>the best rank-\(k\) approximation</b> of the matrix.</p>
    <p>Uses: compression, denoising, recommender systems (matrix factorization of user × item), and LoRA, which trains a low-rank update instead of the whole matrix.</p>
  </div>

  <div class="concept">
    <h3>PCA <span class="en">· Principal Component Analysis</span></h3>
    <ol class="tight">
      <li>Center the data (subtract the mean of each feature). Usually also scale to standard deviation 1.</li>
      <li>Compute the covariance matrix \(C = \frac{1}{n}X^TX\).</li>
      <li>The eigenvectors of \(C\) are the <b>directions</b> (principal components); the eigenvalues are the <b>variance</b> along each direction.</li>
      <li>Keep the \(k\) directions with the largest variance and project onto them.</li>
    </ol>
    <div class="math">\[ \text{explained variance ratio}_k = \frac{\lambda_1 + \dots + \lambda_k}{\sum_i \lambda_i} \]</div>
    <div class="note trap"><b>Trap:</b> without scaling, a feature measured in dollars (range 0–100,000) will dominate PCA over a feature in the range 0–1, purely because of the units.</div>
  </div>

  <div data-widget="pca"></div>
  <div data-ex="evr"></div>

  <h2>Code: thinking in NumPy</h2>
  <pre><code><span class="c"># cosine similarity between a query and every document, with no loop</span>
docs = docs / np.linalg.norm(docs, axis=1, keepdims=True)   <span class="c"># (N, d)</span>
q = q / np.linalg.norm(q)                                    <span class="c"># (d,)</span>
scores = docs @ q                                            <span class="c"># (N,)</span>
top5 = np.argsort(-scores)[:5]

<span class="c"># PCA in 4 lines</span>
Xc = X - X.mean(axis=0)
U, S, Vt = np.linalg.svd(Xc, full_matrices=False)
explained = S**2 / np.sum(S**2)
X2 = Xc @ Vt[:2].T                                           <span class="c"># project to 2 dimensions</span></code></pre>
  <div class="note interview"><b>In the interview:</b> when you are asked to implement something in NumPy, they are checking vectorization and broadcasting. A for loop over rows is a red flag. <code>keepdims=True</code> keeps the shape <code>(N,1)</code> so the division works by broadcasting.</div>
  `,
  exercises: {
    dot: {
      title: "Cosine similarity",
      task: String.raw`<p>\(a = (1, 2, 2)\) and \(b = (2, 0, 1)\). What is the cosine similarity between them? (A fraction is fine.)</p>`,
      answer: 4 / (3 * Math.sqrt(5)), tol: 0.005,
      hint: String.raw`<p>Compute separately: \(a\cdot b\), \(\|a\|\), \(\|b\|\). Note that \(\|a\| = 3\).</p>`,
      solution: String.raw`<p>\(a\cdot b = 2 + 0 + 2 = 4\). \(\|a\| = \sqrt{1+4+4} = 3\), \(\|b\| = \sqrt{4+0+1} = \sqrt5\).</p><p>\(\cos\theta = \frac{4}{3\sqrt5} \approx 0.596\).</p>`,
    },
    params: {
      title: "How many parameters in a layer?",
      task: String.raw`<p>A <code>Linear(512, 256)</code> layer with bias. How many learnable parameters does it have?</p>`,
      answer: 131328, tol: 0,
      hint: String.raw`<p>A \(512\times256\) weight matrix, plus one bias per output neuron.</p>`,
      solution: String.raw`<p>\(512 \cdot 256 = 131{,}072\) weights, plus 256 biases: <b>131,328</b>. A question like this checks that you understand \(W\) connects every input to every output.</p>`,
      placeholder: "number",
    },
    eig: {
      title: "Eigenvalue",
      task: String.raw`<p>What is the <b>largest</b> eigenvalue of \(A = \begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}\)?</p>`,
      answer: 3, tol: 0.001,
      hint: String.raw`<p>\(\det(A-\lambda I) = (2-\lambda)^2 - 1 = 0\). Or: trace = 4 and det = 3, so two numbers that add to 4 and multiply to 3.</p>`,
      solution: String.raw`<p>\((2-\lambda)^2 = 1 \Rightarrow \lambda = 1, 3\). The eigenvector for 3 is \((1,1)/\sqrt2\) and for 1 it is \((1,-1)/\sqrt2\). If this is a covariance matrix, the diagonal direction holds 75% of the variance.</p>`,
    },
    evr: {
      title: "Explained variance",
      task: String.raw`<p>A data covariance matrix has eigenvalues \(5, 3, 1.5, 0.5\). What share of the variance is kept if PCA reduces it to 2 dimensions?</p>`,
      answer: 0.8, tol: 0.005, placeholder: "e.g. 0.6 or 60%",
      solution: String.raw`<p>\(\frac{5+3}{5+3+1.5+0.5} = \frac{8}{10} = 80\%\).</p>`,
    },
  },
  quiz: [
    { q: String.raw`\(X\) is \(64\times 300\) and \(W\) is \(300\times 10\). What is the shape of \(XW\)?`,
      o: [String.raw`\(300\times300\)`, String.raw`\(64\times10\)`, String.raw`\(10\times64\)`, "The product is not defined"], a: 1,
      why: String.raw`The inner dimension (300) cancels and the outer ones remain: \(64\times10\). For example, 64 samples with 10 logits each.` },
    { q: "The cosine similarity between two embeddings is 0. What does that mean?",
      o: ["They are identical in direction and size", "One of them must be the zero vector", "They are orthogonal: no directional similarity", "They point in completely opposite directions"], a: 2,
      why: String.raw`\(\cos 90^\circ = 0\). Completely opposite is \(-1\). (The zero vector is an undefined case, because we divide by the length.)` },
    { q: "What are the principal components in PCA?",
      o: ["The original features with the most missing values", "The eigenvectors of the covariance matrix", "The eigenvalues of the data matrix", "The mean of each column"], a: 1,
      why: "The eigenvectors are the directions, and the matching eigenvalues are the amount of variance along each one." },
    { q: "Why do we scale features before PCA?",
      o: ["So the units of measurement don't decide the components", "Because PCA can't handle negative numbers", "So the covariance matrix comes out square", "To save memory when computing the SVD"], a: 0,
      why: "PCA looks for maximum variance. Variance depends on units, so without scaling 'salary in dollars' beats 'age in years'." },
    { q: String.raw`Why does Ridge add \(\lambda I\) to \(X^TX\)?`,
      o: ["So training converges in fewer steps", "To zero out the weights of unimportant features", "To add non-linearity to the regression solution", "So the matrix is invertible even with dependent features"], a: 3,
      why: String.raw`Adding \(\lambda\) to the diagonal pushes the eigenvalues away from zero. Zeroing out features is actually the property of L1 (Lasso).` },
    { q: "In an RNN, why is an eigenvalue above 1 in the recurrent weight matrix a problem?",
      o: ["Gradients get multiplied by it over and over and explode", "The network learns too slowly in the first steps", "The matrix becomes singular and has no inverse", "It isn't a problem: it increases the network's memory"], a: 0,
      why: String.raw`In backprop through time you multiply by roughly \(W^T\) at every step. \(\lambda^{100}\) with \(\lambda>1\) explodes, and with \(\lambda<1\) it vanishes. This is the motivation for LSTMs and gradient clipping.` },
  ],
  open: [
    { q: "Explain what PCA is, how you compute it, and when you should not use it.",
      a: String.raw`<p><b>What:</b> linear dimensionality reduction that finds the directions of maximum variance in the data and projects onto them.</p>
      <p><b>How:</b> center (and usually scale), compute the covariance, find the eigenvectors (or run SVD directly on the data, which is numerically more stable), and keep the first \(k\) by explained variance (for example 95%).</p>
      <p><b>When not to:</b> when the structure is non-linear (then t-SNE/UMAP for visualization, or an autoencoder); when you need interpretability, because each component mixes all the features; and when the low-variance direction is the one that separates the classes (PCA never looks at the label).</p>` },
    { q: "How would you find the 10 documents most similar to a query among 100 million embeddings?",
      a: String.raw`<p>Computing cosine against all 100 million (brute force) is \(O(N\cdot d)\) per query. Too slow for real time.</p>
      <p>The solution is <b>Approximate Nearest Neighbors</b>: for example HNSW (a graph), IVF (partition into clusters and only search the nearest ones), and Product Quantization to compress the vectors. Libraries: FAISS, ScaNN; or a vector DB such as Milvus, Qdrant or pgvector.</p>
      <p>Normalize every vector to length 1 up front, so cosine = inner product. Measure <b>recall@k</b> against brute force to tune the trade-off between accuracy and latency.</p>` },
    { q: "What is the difference between eigendecomposition and SVD?",
      a: String.raw`<p>Eigendecomposition (\(A = Q\Lambda Q^{-1}\)) is defined only for square matrices, and does not always exist. SVD (\(A = U\Sigma V^T\)) exists for <b>every</b> matrix, and the singular values are always non-negative.</p>
      <p>The link: the singular values of \(A\) are the square roots of the eigenvalues of \(A^TA\), and \(V\) holds its eigenvectors. That is why PCA is done in practice with SVD on the centered data.</p>` },
  ],
});

/* ---------- widget: PCA on a correlated 2D cloud ---------- */
G.widget("pca", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Live PCA</h3>
    <div class="sub">Change the correlation and the spread. The blue line is the first principal component and the orange one is the second. Their lengths are proportional to the standard deviation in that direction.</div>
    <svg viewBox="0 0 400 300" role="img" aria-label="A point cloud with its principal components"></svg>
    <div class="ctrl">
      <label>Correlation \(\rho\) <input type="range" min="-0.95" max="0.95" step="0.05" value="0.7" data-k="rho"><output></output></label>
      <label>Spread ratio \(\sigma_y/\sigma_x\) <input type="range" min="0.3" max="2" step="0.1" value="1" data-k="ratio"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="l1"></b><small>\(\lambda_1\)</small></div>
      <div class="stat"><b data-s="l2"></b><small>\(\lambda_2\)</small></div>
      <div class="stat"><b data-s="evr"></b><small>Variance explained by PC1</small></div>
      <div class="stat"><b data-s="ang"></b><small>PC1 angle</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const svg = el.querySelector("svg");
  const N = 220;
  // Fixed standard-normal pairs so the cloud does not jump while dragging.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const z = Array.from({ length: N }, () => {
    const u = Math.max(rnd(), 1e-9), v = rnd();
    const r = Math.sqrt(-2 * Math.log(u));
    return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)];
  });
  const inputs = [...el.querySelectorAll("input")];
  function draw() {
    const rho = +inputs[0].value, ratio = +inputs[1].value;
    inputs.forEach(i => i.nextElementSibling.textContent = (+i.value).toFixed(2));
    const sx = 1, sy = ratio;
    const pts = z.map(([a, b]) => [sx * a, sy * (rho * a + Math.sqrt(1 - rho * rho) * b)]);
    const mx = pts.reduce((s, p) => s + p[0], 0) / N, my = pts.reduce((s, p) => s + p[1], 0) / N;
    let cxx = 0, cyy = 0, cxy = 0;
    pts.forEach(([x, y]) => { cxx += (x - mx) ** 2; cyy += (y - my) ** 2; cxy += (x - mx) * (y - my); });
    cxx /= N; cyy /= N; cxy /= N;
    const tr = cxx + cyy, det = cxx * cyy - cxy * cxy;
    const disc = Math.sqrt(Math.max(tr * tr / 4 - det, 0));
    const l1 = tr / 2 + disc, l2 = tr / 2 - disc;
    let v1 = Math.abs(cxy) > 1e-9 ? [l1 - cyy, cxy] : (cxx >= cyy ? [1, 0] : [0, 1]);
    const n1 = Math.hypot(...v1); v1 = [v1[0] / n1, v1[1] / n1];
    const v2 = [-v1[1], v1[0]];
    const S = 40, cx = 200, cy = 150;
    const P = (x, y) => [cx + x * S, cy - y * S];
    let h = `<line x1="0" y1="150" x2="400" y2="150" class="d-line" opacity=".25"/><line x1="200" y1="0" x2="200" y2="300" class="d-line" opacity=".25"/>`;
    h += pts.map(([x, y]) => { const [a, b] = P(x - mx, y - my); return `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="2.6" fill="var(--ink-soft)" opacity=".55"/>`; }).join("");
    const arrow = (v, l, col) => { const k = 2 * Math.sqrt(l); const [a, b] = P(v[0] * k, v[1] * k); const [c, d] = P(-v[0] * k, -v[1] * k); return `<line x1="${c}" y1="${d}" x2="${a}" y2="${b}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`; };
    h += arrow(v2, l2, "var(--warm)") + arrow(v1, l1, "var(--accent)");
    svg.innerHTML = h;
    const q = (k) => el.querySelector(`[data-s="${k}"]`);
    const evr = l1 / (l1 + l2);
    q("l1").textContent = l1.toFixed(2);
    q("l2").textContent = l2.toFixed(2);
    q("evr").textContent = (evr * 100).toFixed(0) + "%";
    let ang = Math.atan2(v1[1], v1[0]) * 180 / Math.PI; if (ang < 0) ang += 180; if (ang > 90) ang -= 180;
    q("ang").textContent = ang.toFixed(0) + "°";
    q("msg").textContent = evr > 0.9
      ? "Almost all the information lies in one direction: you can drop to 1 dimension without losing much."
      : evr < 0.6
        ? "The variance is split almost evenly between the two directions: reducing the dimension here would lose a lot of information."
        : "Most of the information is in PC1, but PC2 still contributes. The decision depends on how much loss is acceptable.";
  }
  inputs.forEach(i => i.addEventListener("input", draw));
  draw();
});
