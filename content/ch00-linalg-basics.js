/* Chapter 0: Linear algebra basics (English, LTR).
   lang: "en" makes the engine render this chapter left-to-right with English UI strings. */
G.chapter({
  id: "la-basics",
  group: "math",
  lang: "en",
  title: "Linear Algebra Basics",
  sub: "A ground-up refresher: vectors, dot products, matrices, multiplication, determinants, inverses and rank",
  intro: String.raw`This chapter rebuilds linear algebra from zero, slowly and with worked examples. If you are rusty, start here before the ML-focused linear algebra chapter. Every idea comes with the question "what does this look like in ML code?", because that is how interviewers ask about it.`,
  html: String.raw`
  <div class="note key"><b>How to use this chapter:</b> read a section, then do the exercise right after it with pen and paper before checking. Linear algebra is learned with your hands, not your eyes.</div>

  <h2>1. Scalars, vectors, matrices, tensors</h2>
  <div class="concept">
    <div class="table-wrap"><table>
      <thead><tr><th>Object</th><th>What it is</th><th>Notation</th><th>NumPy shape</th><th>ML example</th></tr></thead>
      <tbody>
        <tr><td><b>Scalar</b></td><td>A single number</td><td>\(a,\ \lambda\)</td><td><code>()</code></td><td>learning rate, a loss value</td></tr>
        <tr><td><b>Vector</b></td><td>An ordered list of numbers</td><td>\(x \in \mathbb{R}^n\)</td><td><code>(n,)</code></td><td>one user's features, one word embedding</td></tr>
        <tr><td><b>Matrix</b></td><td>A grid of numbers: rows × columns</td><td>\(A \in \mathbb{R}^{m\times n}\)</td><td><code>(m, n)</code></td><td>a dataset (rows = samples), a layer's weights</td></tr>
        <tr><td><b>Tensor</b></td><td>The same idea with more axes</td><td>–</td><td><code>(B, C, H, W)</code></td><td>a batch of color images</td></tr>
      </tbody>
    </table></div>
    <p>Convention used everywhere in this guide: vectors are <b>columns</b> by default, and a dataset \(X\) has <b>one sample per row</b>, so \(X\) with 1,000 samples and 20 features is \(1000 \times 20\).</p>
    <div class="math">\[ x = \begin{pmatrix} 3 \\ -1 \\ 2 \end{pmatrix} \in \mathbb{R}^3 \qquad A = \begin{pmatrix} 1 & 2 & 0 \\ 4 & -1 & 3 \end{pmatrix} \in \mathbb{R}^{2\times 3} \]</div>
    <p>The entry in row \(i\), column \(j\) is written \(a_{ij}\). Above, \(a_{12} = 2\) and \(a_{23} = 3\). Row first, column second, always.</p>
  </div>

  <h2>2. Vector operations</h2>
  <div class="concept">
    <h3>Addition and scaling</h3>
    <p>Both work <b>element by element</b>, and only make sense for vectors of the same length:</p>
    <div class="math">\[ \begin{pmatrix} 1 \\ 2 \end{pmatrix} + \begin{pmatrix} 3 \\ -1 \end{pmatrix} = \begin{pmatrix} 4 \\ 1 \end{pmatrix} \qquad 3\begin{pmatrix} 1 \\ 2 \end{pmatrix} = \begin{pmatrix} 3 \\ 6 \end{pmatrix} \]</div>
    <p>Geometrically, a vector is an <b>arrow</b> from the origin. Adding two arrows means placing them tip to tail. Multiplying by a scalar stretches the arrow (and flips it if the scalar is negative).</p>
    <h3>Linear combination</h3>
    <p>A <b>linear combination</b> of vectors \(v_1, \dots, v_k\) is any \(c_1 v_1 + c_2 v_2 + \dots + c_k v_k\). This single idea is the heart of the subject: a matrix times a vector <i>is</i> a linear combination of the matrix's columns (section 6).</p>
    <div class="note analogy"><b>Intuition:</b> a smoothie recipe. The ingredients are vectors, the amounts are the coefficients \(c_i\), and the result is a linear combination.</div>
  </div>

  <h2>3. Length, distance and normalization</h2>
  <div class="concept">
    <p>The <b>length</b> (or <b>L2 norm</b>) of a vector comes straight from Pythagoras:</p>
    <div class="math">\[ \|x\| = \sqrt{x_1^2 + x_2^2 + \dots + x_n^2} \qquad \left\|\begin{pmatrix} 3 \\ 4 \end{pmatrix}\right\| = \sqrt{9 + 16} = 5 \]</div>
    <ul class="tight">
      <li><b>Distance</b> between two vectors is the length of their difference: \(d(x, y) = \|x - y\|\). This is what k-nearest-neighbors uses.</li>
      <li>A <b>unit vector</b> has length 1. To <b>normalize</b> a vector, divide it by its length: \(\hat x = x / \|x\|\). It keeps the direction and drops the size.</li>
      <li>The <b>L1 norm</b> is \(\|x\|_1 = \sum_i |x_i|\) ("taxicab distance"). You will meet it again in Lasso regularization.</li>
    </ul>
  </div>
  <div data-ex="norm"></div>

  <h2>4. The dot product</h2>
  <div class="concept">
    <p>Multiply matching entries and add everything up. The result is a <b>single number</b>:</p>
    <div class="math">\[ a \cdot b = a^T b = \sum_{i=1}^{n} a_i b_i \qquad \begin{pmatrix} 1 \\ 2 \\ 3 \end{pmatrix} \cdot \begin{pmatrix} 4 \\ 0 \\ -1 \end{pmatrix} = 4 + 0 - 3 = 1 \]</div>
    <p>The same number has a geometric meaning:</p>
    <div class="math">\[ a \cdot b = \|a\|\,\|b\|\cos\theta \]</div>
    <ul class="tight">
      <li>Positive: the vectors point roughly the same way (\(\theta &lt; 90^\circ\)).</li>
      <li>Zero: they are <b>orthogonal</b> (perpendicular). Nothing in common.</li>
      <li>Negative: they point in roughly opposite directions.</li>
      <li>\(x \cdot x = \|x\|^2\). The dot product of a vector with itself is its squared length.</li>
    </ul>
    <h3>Projection</h3>
    <p>How much of \(a\) lies along \(b\)? The <b>projection</b> of \(a\) onto \(b\) is</p>
    <div class="math">\[ \text{proj}_b(a) = \frac{a\cdot b}{b \cdot b}\, b \]</div>
    <p>If \(b\) is a unit vector this is just \((a\cdot b)\,b\): the dot product tells you the <b>length of the shadow</b> of \(a\) on \(b\). PCA, least squares and attention are all built on this.</p>
    <div class="note interview"><b>In ML:</b> a neuron computes \(w \cdot x + b\). A linear model's prediction is a dot product. Similarity search over embeddings uses dot products (cosine similarity = dot product of normalized vectors).</div>
  </div>
  <div data-ex="dot"></div>
  <div data-ex="proj"></div>

  <h2>5. Matrices: special shapes worth knowing</h2>
  <div class="concept">
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>Square</dt><dd>Same number of rows and columns (\(n\times n\)). Only square matrices can have a determinant or an inverse.</dd>
      <dt>Identity \(I\)</dt><dd>1s on the diagonal, 0 elsewhere. \(AI = IA = A\). The "do nothing" matrix.</dd>
      <dt>Diagonal</dt><dd>Non-zero only on the diagonal. Multiplying by it scales each coordinate separately.</dd>
      <dt>Symmetric</dt><dd>\(A = A^T\): mirror image across the diagonal. Covariance matrices are symmetric.</dd>
      <dt>Zero</dt><dd>All entries 0.</dd>
      <dt>Transpose \(A^T\)</dt><dd>Swap rows and columns: \((A^T)_{ij} = a_{ji}\). An \(m\times n\) matrix becomes \(n\times m\).</dd>
    </dl>
    <div class="math">\[ \begin{pmatrix} 1 & 2 & 0 \\ 4 & -1 & 3 \end{pmatrix}^T = \begin{pmatrix} 1 & 4 \\ 2 & -1 \\ 0 & 3 \end{pmatrix} \qquad (AB)^T = B^T A^T \]</div>
  </div>

  <h2>6. Matrix times vector</h2>
  <div class="concept">
    <p>For \(A\) of shape \(m\times n\) and \(x\) of length \(n\), the result \(y = Ax\) has length \(m\). There are two equally correct ways to see it, and you should be fluent in both.</p>
    <h3>View 1: dot product with each row</h3>
    <div class="math">\[ \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\begin{pmatrix} 5 \\ 6 \end{pmatrix} = \begin{pmatrix} 1\cdot5 + 2\cdot6 \\ 3\cdot5 + 4\cdot6 \end{pmatrix} = \begin{pmatrix} 17 \\ 39 \end{pmatrix} \]</div>
    <p>Each output entry is "row \(i\) of \(A\)" dotted with \(x\). This is how a dense layer computes each neuron.</p>
    <h3>View 2: a linear combination of the columns</h3>
    <div class="math">\[ \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\begin{pmatrix} 5 \\ 6 \end{pmatrix} = 5\begin{pmatrix} 1 \\ 3 \end{pmatrix} + 6\begin{pmatrix} 2 \\ 4 \end{pmatrix} = \begin{pmatrix} 17 \\ 39 \end{pmatrix} \]</div>
    <p>The entries of \(x\) say "how much of each column to take". This view explains what a matrix <i>does</i>: the outputs it can produce are exactly the combinations of its columns (its <b>column space</b>).</p>
    <div class="note trap"><b>Shape check:</b> the number of <b>columns</b> of \(A\) must equal the length of \(x\). A \(2\times3\) matrix cannot multiply a vector of length 2.</div>
  </div>
  <div data-ex="mv"></div>

  <h2>7. Matrix times matrix</h2>
  <div class="concept">
    <p>\(C = AB\) is defined when the <b>inner dimensions match</b>:</p>
    <div class="math">\[ \underset{m\times \color{#3355D6}{n}}{A}\ \underset{\color{#3355D6}{n}\times p}{B} = \underset{m\times p}{C} \qquad c_{ij} = \sum_{k=1}^{n} a_{ik} b_{kj} = (\text{row } i \text{ of } A)\cdot(\text{column } j \text{ of } B) \]</div>
    <p>Worked example:</p>
    <div class="math">\[ \begin{pmatrix} 1 & 2 \\ 0 & 1 \end{pmatrix}\begin{pmatrix} 3 & 0 \\ 1 & 2 \end{pmatrix} = \begin{pmatrix} 1\cdot3+2\cdot1 & 1\cdot0+2\cdot2 \\ 0\cdot3+1\cdot1 & 0\cdot0+1\cdot2 \end{pmatrix} = \begin{pmatrix} 5 & 4 \\ 1 & 2 \end{pmatrix} \]</div>
    <h3>Rules that matter</h3>
    <ul class="tight">
      <li><b>Not commutative:</b> \(AB \ne BA\) in general (often \(BA\) is not even defined).</li>
      <li><b>Associative:</b> \((AB)C = A(BC)\). Same result, but the cost can be very different, so the order of evaluation matters for performance.</li>
      <li><b>Distributive:</b> \(A(B + C) = AB + AC\).</li>
      <li><b>Cost:</b> multiplying \(m\times n\) by \(n\times p\) takes about \(m\cdot n\cdot p\) multiply-adds. This is why GPU speed is quoted in FLOPs.</li>
      <li><b>Element-wise product</b> (Hadamard, \(A\odot B\)) is a different operation: same-shaped matrices, entry by entry. In NumPy, <code>A * B</code> is element-wise and <code>A @ B</code> is matrix multiplication. Mixing them up is the classic bug.</li>
    </ul>
  </div>
  <div data-ex="mm"></div>
  <div data-ex="shape"></div>

  <h2>8. A matrix is a transformation</h2>
  <div class="concept">
    <p>A \(2\times2\) matrix moves every point of the plane. The fastest way to read it: <b>the columns are where the basis vectors land</b>. The first column is where \(\hat\imath = (1,0)\) goes, the second is where \(\hat\jmath = (0,1)\) goes, and everything else follows by linearity.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Matrix</th><th>Effect</th></tr></thead>
      <tbody>
        <tr><td>\(\begin{pmatrix} 2 & 0 \\ 0 & 0.5 \end{pmatrix}\)</td><td>Stretch x by 2, squash y by half</td></tr>
        <tr><td>\(\begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}\)</td><td>Rotate by \(\theta\) (lengths unchanged)</td></tr>
        <tr><td>\(\begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}\)</td><td>Shear: slide the top sideways</td></tr>
        <tr><td>\(\begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}\)</td><td>Reflect across the x axis</td></tr>
        <tr><td>\(\begin{pmatrix} 1 & 2 \\ 2 & 4 \end{pmatrix}\)</td><td>Collapse the whole plane onto a line (singular)</td></tr>
      </tbody>
    </table></div>
    <p>Multiplying matrices = applying transformations one after another. \(AB\) means "first \(B\), then \(A\)" (read right to left), which is another way to see why \(AB \ne BA\).</p>
  </div>
  <div data-widget="transform2d"></div>

  <h2>9. The determinant</h2>
  <div class="concept">
    <div class="math">\[ \det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc \]</div>
    <p>Meaning: the factor by which the transformation <b>scales area</b> (volume in higher dimensions). The unit square becomes a parallelogram with area \(|\det A|\).</p>
    <ul class="tight">
      <li>\(\det A = 0\): the plane is squashed onto a line or a point. Information is lost and the matrix is <b>singular</b> (not invertible).</li>
      <li>\(\det A &lt; 0\): the orientation flips (like a mirror).</li>
      <li>\(\det(AB) = \det A \cdot \det B\) and \(\det(A^T) = \det A\).</li>
    </ul>
    <p>For \(3\times3\) and larger you will almost never compute it by hand in an interview. Know what it means and when it is zero.</p>
  </div>
  <div data-ex="det"></div>

  <h2>10. The inverse</h2>
  <div class="concept">
    <p>\(A^{-1}\) is the matrix that <b>undoes</b> \(A\): \(A^{-1}A = AA^{-1} = I\). It exists only for square matrices with \(\det A \ne 0\). For \(2\times2\):</p>
    <div class="math">\[ \begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix} \]</div>
    <p>Swap the diagonal, negate the off-diagonal, divide by the determinant. Properties: \((AB)^{-1} = B^{-1}A^{-1}\) and \((A^T)^{-1} = (A^{-1})^T\).</p>
    <div class="note interview"><b>In practice:</b> to solve \(Ax = b\) you almost never compute \(A^{-1}\) explicitly. It is slower and less numerically stable than a direct solver. Use <code>np.linalg.solve(A, b)</code>, or <code>np.linalg.lstsq</code> when there is no exact solution.</div>
  </div>
  <div data-ex="inv"></div>

  <h2>11. Systems of linear equations</h2>
  <div class="concept">
    <p>Any set of linear equations can be written as one matrix equation:</p>
    <div class="math">\[ \begin{cases} 2x + y = 5 \\ x - y = 1 \end{cases} \iff \begin{pmatrix} 2 & 1 \\ 1 & -1 \end{pmatrix}\begin{pmatrix} x \\ y \end{pmatrix} = \begin{pmatrix} 5 \\ 1 \end{pmatrix} \]</div>
    <p>There are exactly three possible outcomes:</p>
    <ul class="tight">
      <li><b>One solution</b>: \(A\) is square and invertible. (Here \(x = 2,\ y = 1\).)</li>
      <li><b>No solution</b>: \(b\) is not in the column space of \(A\). Typical when there are more equations than unknowns, as with data: 1,000 samples, 20 weights. Then we look for the <b>least-squares</b> solution that makes \(\|Ax - b\|\) as small as possible. That is exactly linear regression.</li>
      <li><b>Infinitely many</b>: fewer independent equations than unknowns. Then we pick one, for example the one with the smallest norm (which is what regularization nudges toward).</li>
    </ul>
  </div>

  <h2>12. Independence, span, basis and rank</h2>
  <div class="concept">
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>Span</dt><dd>All the vectors you can reach with linear combinations of a set. Two non-parallel vectors in 2D span the whole plane.</dd>
      <dt>Linearly independent</dt><dd>No vector in the set is a combination of the others. Each one adds a genuinely new direction.</dd>
      <dt>Basis</dt><dd>An independent set that spans the space. Every vector has exactly one way to be written in it. \(\mathbb{R}^n\) needs exactly \(n\) basis vectors.</dd>
      <dt>Rank</dt><dd>The number of independent columns (equals the number of independent rows). The dimension of what the matrix can output.</dd>
      <dt>Full rank</dt><dd>Rank is as large as the shape allows. A square matrix is invertible exactly when it is full rank, exactly when \(\det \ne 0\).</dd>
      <dt>Null space</dt><dd>All \(x\) with \(Ax = 0\). If it contains anything besides 0, different inputs give the same output, so the map cannot be undone.</dd>
    </dl>
    <div class="math">\[ \begin{pmatrix} 1 & 2 \\ 2 & 4 \end{pmatrix}: \text{ the second column is } 2\times \text{the first} \Rightarrow \text{rank} = 1,\ \det = 0 \]</div>
    <div class="note interview"><b>In ML:</b> if one feature is an exact combination of others (say <code>total = price + tax</code>), the data matrix is rank-deficient, \(X^TX\) is singular, and plain linear regression has no unique answer. This is <b>multicollinearity</b>, and it is one reason we add regularization. Low rank is also the idea behind LoRA and matrix factorization for recommendations.</div>
  </div>
  <div data-ex="rank"></div>

  <h2>13. A first look at eigenvectors</h2>
  <div class="concept">
    <p>Most vectors change direction when a matrix acts on them. An <b>eigenvector</b> is a special direction that only gets stretched (or flipped), and the stretch factor is its <b>eigenvalue</b>:</p>
    <div class="math">\[ Av = \lambda v \qquad \begin{pmatrix} 2 & 0 \\ 0 & 3 \end{pmatrix}\begin{pmatrix} 1 \\ 0 \end{pmatrix} = 2\begin{pmatrix} 1 \\ 0 \end{pmatrix} \]</div>
    <p>For a diagonal matrix the eigenvectors are the axes and the eigenvalues are the diagonal entries. The next chapter (in Hebrew) builds on this for PCA and SVD. In the widget above, try the stretch preset: the axes keep their direction, so they are the eigenvectors.</p>
  </div>

  <h2>14. NumPy cheat sheet</h2>
  <pre><code>import numpy as np
x = np.array([3, -1, 2])          <span class="c"># shape (3,)</span>
A = np.array([[1, 2], [3, 4]])    <span class="c"># shape (2, 2)</span>

A.shape, A.T                      <span class="c"># shape, transpose</span>
A @ np.array([5, 6])              <span class="c"># matrix-vector  -> [17, 39]</span>
A @ A                             <span class="c"># matrix-matrix</span>
A * A                             <span class="c"># element-wise (NOT matrix multiplication)</span>
np.dot(x, x), np.linalg.norm(x)   <span class="c"># dot product, length</span>
np.linalg.det(A), np.linalg.inv(A)
np.linalg.solve(A, np.array([1, 2]))   <span class="c"># solve Ax = b (prefer this over inv)</span>
np.linalg.matrix_rank(A)
np.eye(3)                         <span class="c"># 3x3 identity</span>

<span class="c"># axis: which dimension gets collapsed</span>
X = np.random.randn(100, 5)       <span class="c"># 100 samples, 5 features</span>
X.mean(axis=0)                    <span class="c"># per-feature mean   -> shape (5,)</span>
X.mean(axis=1)                    <span class="c"># per-sample mean    -> shape (100,)</span>

<span class="c"># broadcasting: (100, 5) - (5,) works, the row is repeated for every sample</span>
Xc = X - X.mean(axis=0)           <span class="c"># center every feature</span></code></pre>
  <div class="note trap"><b>Shape bugs:</b> <code>(n,)</code> and <code>(n, 1)</code> are different. Subtracting a <code>(n,)</code> array from an <code>(n, 1)</code> array broadcasts to <code>(n, n)</code> silently. When in doubt, print <code>.shape</code> after every step.</div>
  `,
  exercises: {
    norm: {
      title: "Length of a vector",
      task: String.raw`<p>What is the length \(\|x\|\) of \(x = (2, -3, 6)\)?</p>`,
      answer: 7, tol: 0.001, placeholder: "number",
      hint: String.raw`<p>Square each entry, add them up, take the square root.</p>`,
      solution: String.raw`<p>\(\sqrt{4 + 9 + 36} = \sqrt{49} = 7\). The unit vector in the same direction is \((2/7,\ -3/7,\ 6/7)\).</p>`,
    },
    dot: {
      title: "Dot product",
      task: String.raw`<p>Compute \((1, 2, 3) \cdot (4, -5, 6)\).</p>`,
      answer: 12, tol: 0, placeholder: "number",
      solution: String.raw`<p>\(1\cdot4 + 2\cdot(-5) + 3\cdot6 = 4 - 10 + 18 = 12\). Positive, so the two vectors point roughly the same way.</p>`,
    },
    proj: {
      title: "Projection",
      task: String.raw`<p>Project \(a = (3, 4)\) onto \(b = (1, 1)\). The result is \(c\cdot b\) for some number \(c\). What is \(c\)?</p>`,
      answer: 3.5, tol: 0.001, placeholder: "number",
      hint: String.raw`<p>\(c = \dfrac{a\cdot b}{b\cdot b}\).</p>`,
      solution: String.raw`<p>\(a\cdot b = 7\) and \(b\cdot b = 2\), so \(c = 3.5\) and the projection is \((3.5,\ 3.5)\). Check: the leftover \(a - (3.5, 3.5) = (-0.5,\ 0.5)\) is orthogonal to \(b\), since \(-0.5 + 0.5 = 0\).</p>`,
    },
    mv: {
      title: "Matrix times vector",
      task: String.raw`<p>\(A = \begin{pmatrix} 2 & -1 & 0 \\ 1 & 3 & 2 \end{pmatrix}\), \(x = (1, 2, -1)\). What is the <b>second</b> entry of \(Ax\)?</p>`,
      answer: 5, tol: 0, placeholder: "number",
      hint: String.raw`<p>Take the second row of \(A\) and dot it with \(x\).</p>`,
      solution: String.raw`<p>Second row: \(1\cdot1 + 3\cdot2 + 2\cdot(-1) = 1 + 6 - 2 = 5\). The full result is \(Ax = (0,\ 5)\): a \(2\times3\) matrix maps \(\mathbb{R}^3\) to \(\mathbb{R}^2\).</p>`,
    },
    mm: {
      title: "Matrix times matrix",
      task: String.raw`<p>\(A = \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\), \(B = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}\). What is the entry in row 1, column 1 of \(AB\)?</p>`,
      answer: 2, tol: 0, placeholder: "number",
      hint: String.raw`<p>Row 1 of \(A\) dotted with column 1 of \(B\).</p>`,
      solution: String.raw`<p>\((1, 2)\cdot(0, 1) = 2\). In full, \(AB = \begin{pmatrix} 2 & 1 \\ 4 & 3 \end{pmatrix}\): \(B\) swaps the columns of \(A\). But \(BA = \begin{pmatrix} 3 & 4 \\ 1 & 2 \end{pmatrix}\) swaps the rows instead, so \(AB \ne BA\).</p>`,
    },
    shape: {
      title: "Shapes",
      task: String.raw`<p>\(X\) is \(64\times 784\) (a batch of 64 flattened images) and \(W\) is \(784\times 10\). How many numbers are in \(XW\)?</p>`,
      answer: 640, tol: 0, placeholder: "number",
      solution: String.raw`<p>The inner 784s cancel, leaving \(64\times10 = 640\) numbers: 10 scores (logits) for each of the 64 images. Computing it costs about \(64\cdot784\cdot10 \approx 500{,}000\) multiply-adds.</p>`,
    },
    det: {
      title: "Determinant",
      task: String.raw`<p>What is \(\det\begin{pmatrix} 3 & 1 \\ 2 & 4 \end{pmatrix}\)?</p>`,
      answer: 10, tol: 0, placeholder: "number",
      solution: String.raw`<p>\(3\cdot4 - 1\cdot2 = 10\). The transformation multiplies every area by 10, and since it is not 0 the matrix is invertible.</p>`,
    },
    inv: {
      title: "Inverse of a 2×2",
      task: String.raw`<p>\(A = \begin{pmatrix} 4 & 7 \\ 2 & 6 \end{pmatrix}\). What is the top-left entry of \(A^{-1}\)?</p>`,
      answer: 0.6, tol: 0.001, placeholder: "number",
      hint: String.raw`<p>First the determinant, then swap the diagonal, negate the off-diagonal, and divide.</p>`,
      solution: String.raw`<p>\(\det A = 24 - 14 = 10\). \(A^{-1} = \frac{1}{10}\begin{pmatrix} 6 & -7 \\ -2 & 4 \end{pmatrix} = \begin{pmatrix} 0.6 & -0.7 \\ -0.2 & 0.4 \end{pmatrix}\). Check one entry of \(AA^{-1}\): \(4\cdot0.6 + 7\cdot(-0.2) = 2.4 - 1.4 = 1\). ✓</p>`,
    },
    rank: {
      title: "Rank",
      task: String.raw`<p>What is the rank of \(\begin{pmatrix} 1 & 2 & 3 \\ 2 & 4 & 6 \\ 1 & 0 & 1 \end{pmatrix}\)?</p>`,
      answer: 2, tol: 0, placeholder: "number",
      hint: String.raw`<p>Compare the first two rows.</p>`,
      solution: String.raw`<p>Row 2 is exactly \(2\times\) row 1, so it adds nothing new. Rows 1 and 3 are not multiples of each other, so they are independent. Rank = 2, which also means \(\det = 0\) and the matrix is not invertible.</p>`,
    },
  },
  quiz: [
    { q: String.raw`What is the shape of \(AB\) if \(A\) is \(3\times5\) and \(B\) is \(5\times2\)?`,
      o: [String.raw`\(5\times5\)`, String.raw`\(3\times2\)`, String.raw`\(2\times3\)`, "It is not defined"], a: 1,
      why: "The inner dimensions (5 and 5) match and cancel. The outer ones (3 and 2) give the result's shape." },
    { q: "Two non-zero vectors have a dot product of 0. What does that tell you?",
      o: ["They are equal", "They are orthogonal (perpendicular)", "They point in opposite directions", "One of them has length 1"], a: 1,
      why: String.raw`\(a\cdot b = \|a\|\|b\|\cos\theta = 0\) with non-zero lengths means \(\cos\theta = 0\), so \(\theta = 90^\circ\). Opposite directions give a negative dot product.` },
    { q: "In NumPy, what is the difference between A * B and A @ B?",
      o: ["There is no difference", "* is matrix multiplication, @ is element-wise", "* is element-wise, @ is matrix multiplication", "@ only works on vectors"], a: 2,
      why: "A * B multiplies matching entries (shapes must match or broadcast). A @ B is the row-times-column product." },
    { q: String.raw`A \(2\times2\) matrix has determinant 0. Which statement is true?`,
      o: ["It has no inverse: it squashes the plane onto a line", "It is the identity matrix, so it changes nothing", "It doubles every area but keeps the shape", "It is a rotation that preserves every length"], a: 0,
      why: "A determinant of 0 means areas collapse to 0, information is lost, and nothing can undo it. Rotations have determinant 1." },
    { q: "Where does the first column of a 2×2 matrix tell you something lands?",
      o: ["The origin", "The point (1, 1)", "The basis vector (0, 1)", "The basis vector (1, 0)"], a: 3,
      why: String.raw`\(A\begin{pmatrix}1\\0\end{pmatrix}\) picks out the first column. The second column is where \((0, 1)\) lands.` },
    { q: "Which is generally true for square matrices A and B?",
      o: ["AB = BA", "(AB)ᵀ = AᵀBᵀ", "(AB)C = A(BC)", "det(A + B) = det A + det B"], a: 2,
      why: "Matrix multiplication is associative but not commutative. The transpose of a product reverses the order: (AB)ᵀ = BᵀAᵀ. Determinants multiply, they do not add." },
    { q: String.raw`You need to solve \(Ax = b\) in code. What is the usual best practice?`,
      o: ["Compute inv(A) first, then multiply it by b", "Use np.linalg.solve(A, b), or lstsq if needed", "Loop over the equations and solve them one by one", "Transpose A and multiply the result by b"], a: 1,
      why: "A direct solver is faster and numerically more stable than forming the inverse. Least squares handles over-determined systems such as regression." },
    { q: "Your feature matrix has a column that equals the sum of two other columns. What is the consequence?",
      o: ["It is rank-deficient: least squares has no unique answer", "Training gets faster because there is less to learn", "Nothing: models ignore duplicated information", "The matrix becomes symmetric and easier to invert"], a: 0,
      why: String.raw`A dependent column lowers the rank, \(X^TX\) becomes singular, and infinitely many weight vectors fit equally well. Regularization (Ridge) picks a unique, stable one.` },
  ],
  open: [
    { q: "Explain the two ways of thinking about a matrix-vector product, and why each one is useful.",
      a: String.raw`<p><b>Row view:</b> each output entry is the dot product of one row of \(A\) with \(x\). This is how you compute it, and how a dense layer computes each neuron's pre-activation: one weight row per neuron.</p>
      <p><b>Column view:</b> \(Ax\) is a linear combination of the columns of \(A\), weighted by the entries of \(x\). This tells you what outputs are possible (the column space), and it is the basis for understanding rank, solvability of \(Ax = b\), and least squares.</p>` },
    { q: "What does the determinant tell you, geometrically and practically?",
      a: String.raw`<p>Geometrically, \(|\det A|\) is the factor by which \(A\) scales areas (or volumes), and its sign says whether orientation is flipped.</p>
      <p>Practically, \(\det A = 0\) means the matrix is singular: it collapses some direction to zero, so it has no inverse, \(Ax = b\) has either no solution or infinitely many, and the columns are linearly dependent. In numerical work we look at the condition number rather than the determinant, because a determinant can be tiny for a perfectly well-behaved matrix (just scale it down).</p>` },
    { q: "What is rank, and where does it show up in machine learning?",
      a: String.raw`<p>Rank is the number of linearly independent columns (equivalently rows): the dimension of the space the matrix can map onto.</p>
      <ul class="tight"><li><b>Multicollinearity:</b> dependent features make the data matrix rank-deficient and linear regression unstable; regularization fixes it.</li>
      <li><b>Low-rank approximation:</b> SVD keeps the top-\(k\) components for compression and denoising, and PCA is built on it.</li>
      <li><b>Recommendations:</b> a user × item rating matrix is modeled as the product of two thin matrices (matrix factorization).</li>
      <li><b>LoRA:</b> fine-tunes a large model by learning a low-rank update \(\Delta W = BA\) instead of the full weight matrix.</li></ul>` },
    { q: "Why does the order matter in matrix multiplication, and when does it matter for performance?",
      a: String.raw`<p>Matrix multiplication is composition of transformations: \(AB\) applies \(B\) first and then \(A\). Rotating then stretching is different from stretching then rotating, so \(AB \ne BA\) in general.</p>
      <p>It is associative, so \((AB)C = A(BC)\) gives the same result, but the cost can differ a lot. With \(A\) of shape \(1000\times1000\), \(B\) of shape \(1000\times1000\) and a vector \(c\), computing \(A(Bc)\) takes about \(2\times10^6\) operations, while \((AB)c\) takes about \(10^9\). Choosing the cheapest parenthesization is exactly what libraries do for chains of matrix products.</p>` },
  ],
});

/* ---------- widget: a 2x2 matrix as a transformation of the plane ---------- */
G.widget("transform2d", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>A 2×2 matrix as a transformation</h3>
    <div class="sub">Change the matrix entries or pick a preset. The blue arrow is where \((1,0)\) lands (the first column), the orange arrow is where \((0,1)\) lands (the second column). The shaded shape is the image of the unit square, and its area is \(|\det A|\).</div>
    <svg viewBox="-160 -130 320 260" role="img" aria-label="The unit square transformed by the matrix"></svg>
    <div class="ctrl">
      <label>\(a\) <input type="range" min="-2" max="2" step="0.1" value="1"><output></output></label>
      <label>\(b\) <input type="range" min="-2" max="2" step="0.1" value="0"><output></output></label>
    </div>
    <div class="ctrl">
      <label>\(c\) <input type="range" min="-2" max="2" step="0.1" value="0"><output></output></label>
      <label>\(d\) <input type="range" min="-2" max="2" step="0.1" value="1"><output></output></label>
    </div>
    <div class="btn-row start">
      <button type="button" class="btn ghost small" data-p="1,0,0,1">Identity</button>
      <button type="button" class="btn ghost small" data-p="2,0,0,0.5">Stretch</button>
      <button type="button" class="btn ghost small" data-p="0.7,-0.7,0.7,0.7">Rotate 45°</button>
      <button type="button" class="btn ghost small" data-p="1,1,0,1">Shear</button>
      <button type="button" class="btn ghost small" data-p="1,0,0,-1">Reflect</button>
      <button type="button" class="btn ghost small" data-p="1,2,0.5,1">Singular</button>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="m"></b><small>\(A = \begin{pmatrix} a & b \\ c & d \end{pmatrix}\)</small></div>
      <div class="stat"><b data-s="det"></b><small>\(\det A = ad - bc\)</small></div>
      <div class="stat"><b data-s="rank"></b><small>rank</small></div>
    </div>
    <div class="verdict" data-s="msg"></div>`;
  const svg = el.querySelector("svg");
  const ins = [...el.querySelectorAll("input")];
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  const S = 50;                                    // pixels per unit
  const P = (x, y) => [x * S, -y * S];             // math coords -> svg coords (y up)
  const f = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(1).replace("-0.0", "0.0");
  function arrow(x, y, col) {
    const [u, v] = P(x, y);
    const len = Math.hypot(u, v);
    if (len < 1) return "";
    const ux = u / len, uy = v / len, h = 9;
    const hx = u - ux * h, hy = v - uy * h;
    return `<line x1="0" y1="0" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M${u.toFixed(1)},${v.toFixed(1)} L${(hx - uy * 6).toFixed(1)},${(hy + ux * 6).toFixed(1)} L${(hx + uy * 6).toFixed(1)},${(hy - ux * 6).toFixed(1)}Z" fill="${col}"/>`;
  }
  function draw() {
    const [a, b, c, d] = ins.map(i => +i.value);
    ins.forEach(i => i.nextElementSibling.textContent = (+i.value).toFixed(1));
    let h = "";
    // Original grid (faint) and transformed grid lines.
    for (let k = -3; k <= 3; k++) {
      h += `<line x1="${-160}" y1="${-k * S}" x2="160" y2="${-k * S}" stroke="var(--line)" stroke-width="1"/>`;
      h += `<line x1="${k * S}" y1="-130" x2="${k * S}" y2="130" stroke="var(--line)" stroke-width="1"/>`;
    }
    for (let k = -4; k <= 4; k++) {
      // image of the line x = k is the line through k*(a,c) in direction (b,d); likewise for y = k
      const seg = (px, py, dx, dy) => { const [x1, y1] = P(px - 6 * dx, py - 6 * dy), [x2, y2] = P(px + 6 * dx, py + 6 * dy); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--accent)" stroke-opacity=".22" stroke-width="1"/>`; };
      h += seg(k * a, k * c, b, d) + seg(k * b, k * d, a, c);
    }
    const sq = [[0, 0], [a, c], [a + b, c + d], [b, d]].map(([x, y]) => P(x, y).map(n => n.toFixed(1)).join(",")).join(" ");
    h += `<polygon points="0,0 ${S},0 ${S},${-S} 0,${-S}" fill="none" stroke="var(--ink-soft)" stroke-dasharray="4 3"/>`;
    h += `<polygon points="${sq}" fill="var(--ok)" fill-opacity=".25" stroke="var(--ok)" stroke-width="2"/>`;
    h += arrow(a, c, "var(--accent)") + arrow(b, d, "var(--warm)");
    h += `<circle cx="0" cy="0" r="3" fill="var(--ink)"/>`;
    svg.innerHTML = h;
    const det = a * d - b * c;
    const zeroCols = (Math.abs(a) < 1e-9 && Math.abs(c) < 1e-9) && (Math.abs(b) < 1e-9 && Math.abs(d) < 1e-9);
    const rank = zeroCols ? 0 : Math.abs(det) < 1e-9 ? 1 : 2;
    q("m").textContent = `[${f(a)} ${f(b)}; ${f(c)} ${f(d)}]`;
    q("det").textContent = f(det);
    q("rank").textContent = rank;
    const orth = Math.abs(a * b + c * d) < 0.05 && Math.abs(Math.hypot(a, c) - 1) < 0.05 && Math.abs(Math.hypot(b, d) - 1) < 0.05;
    q("msg").textContent = rank < 2
      ? "Singular: the plane is squashed onto a line (or a point). The area is 0, and no inverse can undo this."
      : orth && det > 0
        ? "Rotation: lengths and angles are preserved, and det = 1."
        : det < 0
          ? `Orientation is flipped (det < 0), like a mirror. Areas are scaled by ${f(Math.abs(det))}.`
          : `Areas are scaled by det = ${f(det)}. The matrix is invertible.`;
  }
  ins.forEach(i => i.addEventListener("input", draw));
  el.querySelectorAll("[data-p]").forEach(btn => btn.addEventListener("click", () => {
    btn.dataset.p.split(",").forEach((v, k) => { ins[k].value = v; });
    draw();
  }));
  draw();
});
