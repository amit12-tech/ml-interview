/* Chapter 2: Calculus & optimization */
G.chapter({
  id: "calculus",
  group: "math",
  title: "Calculus and Optimization",
  sub: "Derivatives, gradients, the chain rule, gradient descent, Adam and convexity",
  intro: String.raw`"Training a model" is a fancy name for "finding the minimum of a function". This chapter explains how you find it when there are a billion variables, and why it sometimes fails.`,
  html: String.raw`
  <h2>Derivatives and gradients</h2>
  <div class="concept">
    <h3>Derivative</h3>
    <p>\(f'(x)\) tells you how much \(f\) changes when you nudge \(x\) a little: the slope. At a minimum (or maximum) the slope is zero.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Function</th><th>Derivative</th><th>Where you'll meet it</th></tr></thead>
      <tbody>
        <tr><td>\(x^n\)</td><td>\(n x^{n-1}\)</td><td>MSE</td></tr>
        <tr><td>\(e^x\)</td><td>\(e^x\)</td><td>softmax</td></tr>
        <tr><td>\(\ln x\)</td><td>\(1/x\)</td><td>log-loss, cross-entropy</td></tr>
        <tr><td>\(\sigma(x) = \frac{1}{1+e^{-x}}\)</td><td>\(\sigma(x)(1-\sigma(x))\)</td><td>logistic regression, LSTM gates</td></tr>
        <tr><td>\(\tanh x\)</td><td>\(1 - \tanh^2 x\)</td><td>RNN</td></tr>
        <tr><td>\(\mathrm{ReLU}(x) = \max(0,x)\)</td><td>\(1\) if \(x>0\), otherwise \(0\)</td><td>almost every deep network</td></tr>
      </tbody>
    </table></div>
    <div class="note interview"><b>In the interview:</b> the derivative of sigmoid is at most \(0.25\) (at \(x=0\)). Multiply 20 of those through deep layers and you get \(0.25^{20}\approx 10^{-12}\). That is the <b>vanishing gradient</b>, and the reason ReLU replaced sigmoid in hidden layers.</div>
  </div>

  <div class="concept">
    <h3>Gradient</h3>
    <p>With many variables, take the partial derivative with respect to each one and arrange them in a vector:</p>
    <div class="math">\[ \nabla f(w) = \left( \frac{\partial f}{\partial w_1}, \dots, \frac{\partial f}{\partial w_d} \right) \]</div>
    <p>The gradient points in the direction of <b>steepest ascent</b>, so to go down you move against it. It is perpendicular to the function's contour lines.</p>
    <div class="note analogy"><b>Analogy:</b> you are on a mountain in fog and can only see the slope under your feet. Take a small step downhill, check again, take another step. That is gradient descent.</div>
  </div>

  <h2>The chain rule: the basis of backprop</h2>
  <div class="concept">
    <div class="math">\[ \frac{d}{dx} f(g(x)) = f'(g(x))\cdot g'(x) \qquad \frac{\partial L}{\partial w} = \frac{\partial L}{\partial \hat y}\cdot\frac{\partial \hat y}{\partial z}\cdot\frac{\partial z}{\partial w} \]</div>
    <p>A neural network is a composition of many functions. <b>Backpropagation</b> is simply the chain rule computed from the end back to the start, reusing intermediate results from the forward pass so nothing is computed twice (dynamic programming).</p>
    <h4>The example worth knowing how to derive by heart</h4>
    <p>Logistic regression: \(z = w\cdot x + b\), \(\hat y = \sigma(z)\), \(L = -[y\ln\hat y + (1-y)\ln(1-\hat y)]\).</p>
    <div class="math">\[ \frac{\partial L}{\partial z} = \hat y - y \quad\Rightarrow\quad \frac{\partial L}{\partial w} = (\hat y - y)\,x \]</div>
    <p>The result is neat and simple: "the error times the input". Exactly the same thing comes out for softmax with cross-entropy: \(\partial L/\partial z = p - y\).</p>
    <div class="note ee"><b>From your EE degree:</b> it is like computing sensitivities in a signal-flow graph. Autograd in PyTorch builds the graph during the forward pass, and <code>.backward()</code> walks it in reverse.</div>
  </div>

  <div data-ex="chain"></div>
  <div data-ex="sig"></div>

  <h2>Gradient descent</h2>
  <div class="concept">
    <div class="math">\[ w_{t+1} = w_t - \eta\,\nabla L(w_t) \]</div>
    <p>\(\eta\) is the <b>learning rate</b>, the most important hyperparameter in training.</p>
    <ul class="tight">
      <li><b>Too small</b>: converges, but very slowly, and may get stuck.</li>
      <li><b>Too large</b>: bounces from side to side (oscillation), and if larger still, it diverges (the loss turns into NaN).</li>
      <li>For a quadratic \(\frac{a}{2}w^2\) a step is stable only if \(\eta < 2/a\). In several dimensions the largest \(a\) (the sharpest curvature) sets the ceiling, and the smallest one sets how slowly you progress. The ratio between them is the <b>condition number</b>, which is why normalizing features speeds up training.</li>
    </ul>
  </div>

  <div data-widget="gd"></div>
  <div data-ex="step"></div>
  <div data-ex="maxlr"></div>

  <div class="concept">
    <h3>Batch, mini-batch and SGD</h3>
    <div class="table-wrap"><table>
      <thead><tr><th>Method</th><th>Gradient computed on</th><th>Pro</th><th>Con</th></tr></thead>
      <tbody>
        <tr><td><b>Batch GD</b></td><td>All the data</td><td>Exact direction</td><td>Slow, doesn't fit in memory</td></tr>
        <tr><td><b>SGD</b></td><td>One sample</td><td>Cheap, the noise helps escape local minima</td><td>Very noisy, doesn't use the GPU well</td></tr>
        <tr><td><b>Mini-batch</b></td><td>32–4096 samples</td><td>The balance: parallel on GPU, reasonable noise</td><td>One more hyperparameter</td></tr>
      </tbody>
    </table></div>
    <p><b>Epoch</b> = one pass over all the data. With 1M samples and a batch of 1000, an epoch is 1000 steps.</p>
  </div>

  <div class="concept">
    <h3>Modern optimizers</h3>
    <ul class="tight">
      <li><b>Momentum</b>: a moving average of the gradients. Like a rolling ball: it smooths over noise and speeds up in long valleys.</li>
      <li><b>RMSProp</b>: divides each component by the root of its mean square, so every parameter gets its own learning rate.</li>
      <li><b>Adam</b> = Momentum + RMSProp + bias correction. The default almost everywhere. <b>AdamW</b> decouples weight decay from the update, and it is the standard for training Transformers.</li>
      <li><b>LR schedule</b>: warmup at the start (so Adam's statistics settle), then decay (cosine or linear).</li>
    </ul>
    <div class="math">\[ m_t = \beta_1 m_{t-1} + (1-\beta_1)g_t \qquad v_t = \beta_2 v_{t-1} + (1-\beta_2)g_t^2 \qquad w \leftarrow w - \eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon} \]</div>
  </div>

  <h2>Convexity, and what happens in deep networks</h2>
  <div class="concept">
    <p>A <b>convex</b> function is a "bowl": every local minimum is global. Linear regression with MSE and logistic regression are convex, so GD finds the best solution.</p>
    <p>Neural networks are <b>non-convex</b>. In practice, in high dimensions the main problem is not local minima but <b>saddle points</b> and flat regions. Momentum and noisy SGD help get through them. And a "wide" minimum tends to generalize better than a "sharp" one.</p>
    <div class="note interview"><b>In the interview:</b> "The loss goes down and then jumps to NaN. What do you check?" A learning rate that is too high; exploding gradients (fix: gradient clipping); division by zero or \(\log 0\) (add \(\epsilon\), use <code>log_softmax</code>); unnormalized data or outliers; fp16 overflow (loss scaling or bf16).</div>
  </div>
  `,
  exercises: {
    chain: {
      title: "Chain rule",
      task: String.raw`<p>\(f(x) = (3x+1)^2\). What is \(f'(1)\)?</p>`,
      answer: 24, tol: 0,
      hint: String.raw`<p>The outer function is \(u^2\) and the inner one is \(3x+1\).</p>`,
      solution: String.raw`<p>\(f'(x) = 2(3x+1)\cdot 3\). At \(x=1\): \(2\cdot4\cdot3 = 24\).</p>`,
    },
    sig: {
      title: "The derivative of sigmoid",
      task: String.raw`<p>\(\sigma(0) = 0.5\). What is \(\sigma'(0)\)?</p>`,
      answer: 0.25, tol: 0.001,
      solution: String.raw`<p>\(\sigma'(x) = \sigma(x)(1-\sigma(x)) = 0.5\cdot0.5 = 0.25\). That is the maximum of the derivative, so a chain of sigmoids shrinks gradients by at least 4× per layer.</p>`,
    },
    step: {
      title: "One GD step",
      task: String.raw`<p>\(L(w) = (w-3)^2\), starting at \(w_0 = 0\) with \(\eta = 0.1\). What is \(w_1\)?</p>`,
      answer: 0.6, tol: 0.001,
      hint: String.raw`<p>\(L'(w) = 2(w-3)\). Plug in \(w_0\), then \(w_1 = w_0 - \eta L'(w_0)\).</p>`,
      solution: String.raw`<p>\(L'(0) = -6\). \(w_1 = 0 - 0.1\cdot(-6) = 0.6\). We moved toward the minimum at 3. At each step the distance to the minimum is multiplied by \(1 - 2\eta = 0.8\).</p>`,
    },
    maxlr: {
      title: "The maximum learning rate",
      task: String.raw`<p>\(L(w) = 2w^2\). Above which \(\eta\) does GD diverge?</p>`,
      answer: 0.5, tol: 0.001,
      hint: String.raw`<p>\(w_{t+1} = w_t - \eta\cdot 4w_t = (1-4\eta)w_t\). When is \(|1-4\eta| > 1\)?</p>`,
      solution: String.raw`<p>\(|1-4\eta| < 1 \iff 0 < \eta < 0.5\). In other words \(\eta < 2/a\) with \(a = L'' = 4\). At \(\eta = 0.25\) you reach the minimum in one step; between 0.25 and 0.5 there are oscillations that die out.</p>`,
    },
  },
  quiz: [
    { q: "Which direction does the gradient point in?",
      o: ["Toward the nearest minimum", "The direction of steepest ascent", "Parallel to the contour lines", "Toward the origin"], a: 1,
      why: "The gradient points to the steepest ascent and is perpendicular to the contour lines. That is why GD moves against it." },
    { q: "The loss jumps up and down and doesn't decrease. What is the first step?",
      o: ["Increase the learning rate", "Add more layers", "Decrease the learning rate", "Increase dropout"], a: 2,
      why: "Oscillation is the classic sign of a learning rate that is too large: every step overshoots to the other side of the valley." },
    { q: String.raw`What is the gradient of cross-entropy with softmax with respect to the logits \(z\)?`,
      o: [String.raw`\(p - y\)`, String.raw`\(y\log p\)`, String.raw`\(p(1-p)\)`, String.raw`\(e^z\)`], a: 0,
      why: "The prediction minus the truth. This simplicity is part of why softmax and cross-entropy are fused into one function." },
    { q: "Why did ReLU replace sigmoid in hidden layers?",
      o: ["Its output is a probability, which suits the loss", "It is smooth and differentiable everywhere, including at 0", "It is bounded, so activations can't explode", "Its derivative is 1 on the positive side, so gradients don't decay"], a: 3,
      why: String.raw`The derivative of sigmoid is at most 0.25 and shrinks the gradient at every layer. ReLU passes it through unchanged (and is in fact not differentiable at 0).` },
    { q: "What is the advantage of mini-batch over full batch GD?",
      o: ["Its gradient is more exact, so it reaches the global minimum", "Cheap, parallel steps on GPU, and the noise helps escape flat regions", "It needs no learning rate: the step is set by the batch size", "It sees all the data at every step, so no epochs are needed"], a: 1,
      why: "A batch gradient is a noisy but unbiased estimate of the full gradient, at a much smaller cost." },
    { q: "What does Adam add on top of plain SGD?",
      o: ["Moving averages of the gradient and its square, and a per-parameter rate", "A full Hessian to take an exact Newton step", "Built-in L1 regularization that zeroes unimportant weights", "A random search over weights, with no gradients needed"], a: 0,
      why: "Momentum (first moment) and RMSProp (second moment), with bias correction. A full Hessian is far too expensive for large networks." },
  ],
  open: [
    { q: "Explain backpropagation to someone who only knows basic calculus.",
      a: String.raw`<p>A network is a chain of functions: input → layer → activation → … → loss. We want to know how each weight affects the loss.</p>
      <p><b>Forward:</b> compute the output and keep all the intermediate values. <b>Backward:</b> start from \(\partial L/\partial L = 1\) and walk backwards. At each node, multiply the gradient that arrived from above by the local derivative (the chain rule) and pass it on. That gives every gradient in a single pass, at a cost similar to the forward pass.</p>
      <p>Then the optimizer updates: \(w \leftarrow w - \eta\nabla L\).</p>` },
    { q: "Training converges very slowly. What would you check and change?",
      a: String.raw`<ul class="tight"><li><b>Normalization:</b> features on different scales create a high condition number. StandardScaler, and BatchNorm/LayerNorm in the network.</li>
      <li><b>Learning rate:</b> an LR range test (increase gradually and see where the loss drops fastest), warmup and a schedule.</li>
      <li><b>Optimizer:</b> Adam instead of plain SGD, or momentum.</li>
      <li><b>Initialization:</b> He init for ReLU, Xavier for tanh.</li>
      <li><b>Gradients:</b> look at their norm per layer. Zero = dead (dead ReLU, vanishing); huge = clip them.</li>
      <li><b>Bugs:</b> try to overfit a single batch. If you can't reach near-zero loss on 10 samples, there is a bug in the code, not in the hyperparameters.</li></ul>` },
    { q: "What is the difference between convex and non-convex, and why does it matter?",
      a: String.raw`<p>In a convex function every local minimum is global, so GD with a suitable LR converges to the optimal solution and does not depend on initialization. Linear/logistic regression and SVMs are convex.</p>
      <p>Deep networks are non-convex: the result depends on the initialization, the seed and the data order. In practice the minima you reach are about equally good, and the challenge is flat regions and saddle points. That is also why you check results across several seeds.</p>` },
  ],
});

/* ---------- widget: gradient descent on an elongated bowl ---------- */
G.widget("gd", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Live gradient descent</h3>
    <div class="sub">The function is \(L(x,y) = \tfrac12(a x^2 + y^2)\), an elongated bowl with its minimum at the center. Play with the learning rate, the momentum and the curvature \(a\).</div>
    <svg viewBox="0 0 400 260" role="img" aria-label="A gradient descent path over contour lines"></svg>
    <div class="ctrl">
      <label>learning rate \(\eta\) <input type="range" min="0.02" max="1.2" step="0.01" value="0.3" data-k="lr"><output></output></label>
      <label>momentum \(\beta\) <input type="range" min="0" max="0.95" step="0.05" value="0" data-k="mom"><output></output></label>
      <label>curvature \(a\) <input type="range" min="1" max="10" step="0.5" value="4" data-k="a"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="steps"></b><small>Steps to converge</small></div>
      <div class="stat"><b data-s="loss"></b><small>Loss after 40 steps</small></div>
      <div class="stat"><b data-s="max"></b><small>Max stable \(\eta = 2/a\)</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const svg = el.querySelector("svg");
  const ins = [...el.querySelectorAll("input")];
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  function draw() {
    const [lr, mom, a] = ins.map(i => +i.value);
    ins.forEach(i => i.nextElementSibling.textContent = (+i.value).toFixed(2));
    const S = 40, cx = 200, cy = 130;
    const P = (x, y) => [cx + x * S, cy - y * S];
    let h = "";
    for (const lv of [0.25, 1, 2.5, 5, 9, 15]) {
      const rx = Math.sqrt(2 * lv / a) * S, ry = Math.sqrt(2 * lv) * S;
      h += `<ellipse cx="${cx}" cy="${cy}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" class="d-line" opacity=".35"/>`;
    }
    let x = -4.2, y = 2.6, vx = 0, vy = 0;
    const L = (x, y) => 0.5 * (a * x * x + y * y);
    const pts = [[x, y]];
    let conv = null, diverged = false;
    for (let t = 1; t <= 200; t++) {
      vx = mom * vx - lr * a * x; vy = mom * vy - lr * y;
      x += vx; y += vy;
      if (!isFinite(x) || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) { diverged = true; break; }
      if (t <= 40) pts.push([x, y]);
      if (conv === null && L(x, y) < 1e-3) conv = t;
    }
    const clip = (v, m) => Math.max(-m, Math.min(m, v));
    const path = pts.map(([px, py]) => P(clip(px, 6), clip(py, 4))).map(([u, v]) => `${u.toFixed(1)},${v.toFixed(1)}`).join(" ");
    h += `<polyline points="${path}" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
    h += pts.map(([px, py], i) => { const [u, v] = P(clip(px, 6), clip(py, 4)); return `<circle cx="${u.toFixed(1)}" cy="${v.toFixed(1)}" r="${i === 0 ? 5 : 2.8}" fill="${i === 0 ? "var(--warm)" : "var(--accent)"}"/>`; }).join("");
    h += `<circle cx="${cx}" cy="${cy}" r="4" fill="var(--ok)"/>`;
    svg.innerHTML = h;
    const lf = pts.length > 40 ? L(...pts[40]) : NaN;
    q("steps").textContent = diverged ? "∞" : conv ?? ">200";
    q("loss").textContent = diverged ? "NaN" : lf < 1e-4 ? "≈0" : lf.toFixed(3);
    q("max").textContent = (2 / a).toFixed(2);
    let msg;
    if (diverged) msg = "💥 Diverging: the step along x is too large and every step lands farther away. This is the loss that turns into NaN.";
    else if (lr * a > 1.05 && mom < 0.3) msg = "↔️ Oscillating along the sharp direction (x): each step overshoots the valley. A little more and it diverges.";
    else if (conv === null || conv > 100) msg = "🐢 Slow: along the flat direction (y) the steps are too small. Try momentum, or a larger LR.";
    else msg = mom > 0 ? "✅ Converging. Notice how momentum shortens the path along the flat direction, but too much of it overshoots and circles." : "✅ Converging nicely. Now increase a and watch the same LR start to bounce.";
    q("msg").textContent = msg;
  }
  ins.forEach(i => i.addEventListener("input", draw));
  draw();
});
