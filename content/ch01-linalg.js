/* Chapter 1: Linear algebra */
G.chapter({
  id: "linalg",
  group: "math",
  title: "אלגברה לינארית",
  sub: "וקטורים, מכפלה סקלרית, מטריצות, ערכים עצמיים, SVD ו-PCA",
  intro: String.raw`כל מודל ML הוא בסוף כפל מטריצות ועוד קצת. הפרק הזה מרענן את מה שלמדת בתואר, אבל מנקודת המבט של ML: מה כל מושג <b>אומר</b> על הנתונים, ולמה זה מעניין מראיין.`,
  html: String.raw`
  <div class="note key"><b>המטרה של הפרק:</b> להיות מסוגל להסביר בעל פה מה זה dot product, למה בודקים shapes, ומה PCA עושה בפועל. לא צריך להוכיח משפטים.</div>

  <h2>וקטורים: נקודה, כיוון, ייצוג</h2>
  <div class="concept">
    <h3>וקטור <span class="en">· Vector</span></h3>
    <p>ב-ML וקטור הוא פשוט <b>רשימת מספרים שמתארת דבר אחד</b>: משתמש (גיל, מספר רכישות, זמן באתר), מילה (embedding של 768 מספרים), תמונה (כל הפיקסלים בשורה אחת). מספר האיברים הוא <b>המימד</b>.</p>
    <div class="math">\[ x = (x_1, x_2, \dots, x_d) \in \mathbb{R}^d \]</div>
    <div class="note analogy"><b>מ-Full Stack:</b> זה כמו אובייקט JSON עם שדות מספריים קבועים, רק בלי שמות. הסדר הוא החוזה.</div>
  </div>

  <div class="concept">
    <h3>נורמה: "כמה ארוך" <span class="en">· Norm</span></h3>
    <div class="math">\[ \|x\|_2 = \sqrt{\textstyle\sum_i x_i^2} \qquad \|x\|_1 = \textstyle\sum_i |x_i| \]</div>
    <ul class="tight">
      <li><b>L2</b> (אוקלידית): המרחק "בקו ישר". הבסיס ל-Ridge regularization ול-weight decay.</li>
      <li><b>L1</b> (מנהטן): סכום ערכים מוחלטים. הבסיס ל-Lasso, שמאפס משקלים ולכן בוחר features.</li>
    </ul>
    <div class="note ee"><b>מהתואר בחשמל:</b> \(\|x\|_2^2\) זה בדיוק <b>האנרגיה</b> של אות בדיד. אותו רעיון, שם אחר.</div>
  </div>

  <h2>מכפלה סקלרית: המושג הכי חשוב בפרק</h2>
  <div class="concept">
    <h3>Dot product</h3>
    <div class="math">\[ a \cdot b = \sum_i a_i b_i = \|a\|\,\|b\|\cos\theta \]</div>
    <p>שתי הנוסחאות שוות, ומכאן הכוח שלה: היא מודדת <b>כמה שני וקטורים מצביעים לאותו כיוון</b>, מוכפל בגדלים שלהם.</p>
    <ul class="tight">
      <li>\(\cos\theta = 1\): אותו כיוון. \(\cos\theta = 0\): ניצבים, "לא קשורים". \(\cos\theta = -1\): הפוכים.</li>
      <li><b>Cosine similarity</b> = המכפלה הסקלרית אחרי נרמול לאורך 1. כך משווים embeddings בחיפוש סמנטי, ב-RAG ובמערכות המלצה.</li>
      <li>נוירון בודד הוא \(w \cdot x + b\): מכפלה סקלרית בין הקלט למשקלים. <b>Attention</b> ב-Transformer הוא מכפלות סקלריות בין queries ל-keys.</li>
    </ul>
    <div class="note interview"><b>בראיון:</b> "למה cosine ולא מרחק אוקלידי בין embeddings?" כי cosine מתעלם מהאורך ומתמקד בכיוון. אורך של embedding מושפע לפעמים מדברים כמו תדירות המילה, והכיוון הוא מה שמקודד משמעות. אם כל הווקטורים מנורמלים לאורך 1, שני המדדים נותנים אותו דירוג.</div>
  </div>

  <div data-ex="dot"></div>

  <h2>מטריצות: טרנספורמציה לינארית</h2>
  <div class="concept">
    <h3>מה מטריצה עושה</h3>
    <p>מטריצה \(W\) בגודל \(m\times n\) היא <b>פונקציה</b> שלוקחת וקטור באורך \(n\) ומחזירה וקטור באורך \(m\): \(y = Wx\). היא יכולה לסובב, למתוח, להקרין ולשנות מימד. שכבה ב-neural network היא בדיוק זה, ועוד פונקציית אקטיבציה.</p>
    <h4>כלל ה-shapes (יחסוך לך חצי מהבאגים ב-PyTorch)</h4>
    <div class="math">\[ (m \times \color{#3355D6}{n})\,(\color{#3355D6}{n} \times p) = (m \times p) \]</div>
    <p>המימדים הפנימיים חייבים להיות שווים, והחיצוניים הם התוצאה. ב-batch של 32 דוגמאות עם 128 features שעובר בשכבה ל-64 נוירונים: \(X_{32\times128}\,W_{128\times64} = H_{32\times64}\).</p>
    <div class="note trap"><b>מלכודת:</b> כפל מטריצות <b>לא</b> קומוטטיבי: \(AB \ne BA\) בדרך כלל. ו-\((AB)^T = B^T A^T\), בסדר הפוך.</div>
  </div>

  <div data-ex="params"></div>

  <div class="concept">
    <h3>מושגים שחוזרים</h3>
    <dl class="gloss" style="box-shadow:none;margin:0">
      <dt>Transpose \(A^T\)</dt><dd>היפוך שורות ועמודות.</dd>
      <dt>Identity \(I\)</dt><dd>אחדות באלכסון. \(AI = A\).</dd>
      <dt>Inverse \(A^{-1}\)</dt><dd>קיימת רק למטריצה ריבועית עם \(\det \ne 0\). \(AA^{-1} = I\).</dd>
      <dt>Rank</dt><dd>מספר העמודות הבלתי-תלויות לינארית. "כמה מידע אמיתי יש במטריצה".</dd>
      <dt>Orthogonal \(Q\)</dt><dd>\(Q^TQ = I\). סיבוב או שיקוף בלי מתיחה; שומרת על אורכים.</dd>
      <dt>Positive semi-definite</dt><dd>\(x^TAx \ge 0\) לכל \(x\). כל מטריצת covariance היא כזו.</dd>
    </dl>
  </div>

  <div class="concept">
    <h3>רגרסיה לינארית כבעיית אלגברה</h3>
    <p>מחפשים \(w\) כך ש-\(Xw \approx y\). הפתרון הסגור (<span lang="en">Normal Equation</span>):</p>
    <div class="math">\[ w^* = (X^TX)^{-1}X^Ty \]</div>
    <p>הוא קיים רק אם \(X^TX\) הפיכה. כש-features תלויים זה בזה (<b>multicollinearity</b>) היא כמעט סינגולרית והפתרון מתפוצץ. Ridge מוסיף \(\lambda I\): \(w^* = (X^TX + \lambda I)^{-1}X^Ty\), וזה תמיד הפיך.</p>
    <div class="note interview"><b>בראיון:</b> "למה לא משתמשים בנוסחה הסגורה כשיש מיליון features?" כי היפוך מטריצה \(d\times d\) עולה בערך \(O(d^3)\) ודורש את כל הנתונים בזיכרון. Gradient descent עובד ב-batches וגדל לינארית.</div>
  </div>

  <h2>ערכים ווקטורים עצמיים</h2>
  <div class="concept">
    <h3>Eigenvalues &amp; Eigenvectors</h3>
    <div class="math">\[ Av = \lambda v \]</div>
    <p>וקטור עצמי הוא כיוון ש-\(A\) <b>לא מסובבת</b>, רק מותחת פי \(\lambda\). מוצאים אותם מ-\(\det(A - \lambda I) = 0\).</p>
    <ul class="tight">
      <li>למטריצה סימטרית (כמו covariance) כל הערכים העצמיים ממשיים והווקטורים העצמיים ניצבים זה לזה.</li>
      <li>\(\sum \lambda_i = \mathrm{trace}(A)\) ו-\(\prod \lambda_i = \det(A)\). שימושי לבדיקה מהירה.</li>
    </ul>
    <div class="note ee"><b>מהתואר בחשמל:</b> זה בדיוק מה שעשית עם מערכות \(\dot x = Ax\): הערכים העצמיים קובעים יציבות. אותו רעיון מופיע ב-RNN: אם הערך העצמי הגדול של מטריצת המשקלים גדול מ-1, הגרדיאנטים מתפוצצים; אם קטן מ-1, הם נעלמים.</div>
  </div>

  <div data-ex="eig"></div>

  <h2>SVD ו-PCA</h2>
  <div class="concept">
    <h3>SVD <span class="en">· Singular Value Decomposition</span></h3>
    <div class="math">\[ A = U\Sigma V^T \]</div>
    <p><b>כל</b> מטריצה (גם לא ריבועית) מתפרקת לסיבוב, מתיחה לאורך צירים, וסיבוב. הערכים הסינגולריים ב-\(\Sigma\) מסודרים מהגדול לקטן. אם שומרים רק את \(k\) הגדולים מקבלים את <b>הקירוב הטוב ביותר מדרגה \(k\)</b> למטריצה.</p>
    <p>שימושים: דחיסה, הסרת רעש, מערכות המלצה (matrix factorization של משתמש × פריט), ו-LoRA שמאמן עדכון בדרגה נמוכה במקום את כל המטריצה.</p>
  </div>

  <div class="concept">
    <h3>PCA <span class="en">· Principal Component Analysis</span></h3>
    <ol class="tight">
      <li>ממרכזים את הנתונים (מחסרים ממוצע מכל feature). בדרך כלל גם מנרמלים לסטיית תקן 1.</li>
      <li>מחשבים את מטריצת ה-covariance \(C = \frac{1}{n}X^TX\).</li>
      <li>הווקטורים העצמיים של \(C\) הם <b>הכיוונים</b> (principal components); הערכים העצמיים הם <b>השונות</b> בכל כיוון.</li>
      <li>שומרים את \(k\) הכיוונים עם השונות הגדולה ביותר ומקרינים עליהם.</li>
    </ol>
    <div class="math">\[ \text{explained variance ratio}_k = \frac{\lambda_1 + \dots + \lambda_k}{\sum_i \lambda_i} \]</div>
    <div class="note trap"><b>מלכודת:</b> בלי נרמול, feature שנמדד בשקלים (טווח 0–100,000) ישלוט ב-PCA על פני feature בטווח 0–1, רק בגלל היחידות.</div>
  </div>

  <div data-widget="pca"></div>
  <div data-ex="evr"></div>

  <h2>קוד: לחשוב ב-NumPy</h2>
  <pre><code><span class="c"># cosine similarity בין query לכל המסמכים, בלי לולאה</span>
docs = docs / np.linalg.norm(docs, axis=1, keepdims=True)   <span class="c"># (N, d)</span>
q = q / np.linalg.norm(q)                                    <span class="c"># (d,)</span>
scores = docs @ q                                            <span class="c"># (N,)</span>
top5 = np.argsort(-scores)[:5]

<span class="c"># PCA ב-4 שורות</span>
Xc = X - X.mean(axis=0)
U, S, Vt = np.linalg.svd(Xc, full_matrices=False)
explained = S**2 / np.sum(S**2)
X2 = Xc @ Vt[:2].T                                           <span class="c"># הקרנה ל-2 מימדים</span></code></pre>
  <div class="note interview"><b>בראיון:</b> כשמבקשים ממך לממש משהו ב-NumPy, הם בודקים vectorization ו-broadcasting. לולאת for על שורות היא דגל אדום. <code>keepdims=True</code> שומר את הצורה <code>(N,1)</code> כדי שהחלוקה תעבוד ב-broadcasting.</div>
  `,
  exercises: {
    dot: {
      title: "Cosine similarity",
      task: String.raw`<p>\(a = (1, 2, 2)\) ו-\(b = (2, 0, 1)\). מה ה-cosine similarity ביניהם? (אפשר לכתוב שבר.)</p>`,
      answer: 4 / 9, tol: 0.005,
      hint: String.raw`<p>חשב בנפרד: \(a\cdot b\), \(\|a\|\), \(\|b\|\). שים לב ש-\(\|a\| = 3\).</p>`,
      solution: String.raw`<p>\(a\cdot b = 2 + 0 + 2 = 4\). \(\|a\| = \sqrt{1+4+4} = 3\), \(\|b\| = \sqrt{4+0+1} = \sqrt5\).</p><p>\(\cos\theta = \frac{4}{3\sqrt5} \approx 0.596\).</p>`,
    },
    params: {
      title: "כמה פרמטרים יש בשכבה?",
      task: String.raw`<p>שכבת <code>Linear(512, 256)</code> עם bias. כמה פרמטרים נלמדים יש בה?</p>`,
      answer: 131328, tol: 0,
      hint: String.raw`<p>מטריצת משקלים \(512\times256\), ועוד bias אחד לכל נוירון יציאה.</p>`,
      solution: String.raw`<p>\(512 \cdot 256 = 131{,}072\) משקלים, ועוד 256 ערכי bias: <b>131,328</b>. שאלה כזו בודקת שאתה מבין ש-\(W\) מחבר כל כניסה לכל יציאה.</p>`,
      placeholder: "מספר",
    },
    eig: {
      title: "ערך עצמי",
      task: String.raw`<p>מה הערך העצמי <b>הגדול</b> של \(A = \begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}\)?</p>`,
      answer: 3, tol: 0.001,
      hint: String.raw`<p>\(\det(A-\lambda I) = (2-\lambda)^2 - 1 = 0\). או: trace = 4, det = 3, אז שני מספרים שסכומם 4 ומכפלתם 3.</p>`,
      solution: String.raw`<p>\((2-\lambda)^2 = 1 \Rightarrow \lambda = 1, 3\). הווקטור העצמי של 3 הוא \((1,1)/\sqrt2\) ושל 1 הוא \((1,-1)/\sqrt2\). אם זו מטריצת covariance, הכיוון האלכסוני מחזיק 75% מהשונות.</p>`,
    },
    evr: {
      title: "Explained variance",
      task: String.raw`<p>ל-covariance של נתונים יש ערכים עצמיים \(5, 3, 1.5, 0.5\). איזה אחוז מהשונות נשמר אם מקטינים ל-2 מימדים עם PCA?</p>`,
      answer: 0.8, tol: 0.005, placeholder: "למשל 0.6 או 60%",
      solution: String.raw`<p>\(\frac{5+3}{5+3+1.5+0.5} = \frac{8}{10} = 80\%\).</p>`,
    },
  },
  quiz: [
    { q: String.raw`\(X\) בגודל \(64\times 300\) ו-\(W\) בגודל \(300\times 10\). מה הגודל של \(XW\)?`,
      o: [String.raw`\(300\times300\)`, String.raw`\(64\times10\)`, String.raw`\(10\times64\)`, "הכפל לא מוגדר"], a: 1,
      why: String.raw`המימד הפנימי (300) מתבטל, והחיצוניים נשארים: \(64\times10\). למשל 64 דוגמאות ו-10 logits לכל אחת.` },
    { q: "ה-cosine similarity בין שני embeddings הוא 0. מה המשמעות?",
      o: ["הם זהים בכיוון ובגודל", "אחד מהם בהכרח וקטור האפס", "הם ניצבים: אין ביניהם דמיון כיווני", "הם מצביעים לכיוונים הפוכים לגמרי"], a: 2,
      why: String.raw`\(\cos 90^\circ = 0\). הפוכים לגמרי זה \(-1\). (וקטור אפס הוא מקרה לא מוגדר, כי מחלקים באורך.)` },
    { q: "מה ה-principal components ב-PCA?",
      o: ["ה-features המקוריים עם הכי הרבה ערכים חסרים", "הווקטורים העצמיים של מטריצת ה-covariance", "הערכים העצמיים של מטריצת הנתונים", "הממוצעים של כל עמודה"], a: 1,
      why: "הווקטורים העצמיים הם הכיוונים, והערכים העצמיים המתאימים הם כמות השונות בכל כיוון." },
    { q: "למה מנרמלים features לפני PCA?",
      o: ["כדי שיחידות המדידה לא יקבעו את הרכיבים", "כי PCA לא עובד עם מספרים שליליים", "כדי שמטריצת ה-covariance תהיה ריבועית", "כדי לחסוך זיכרון בחישוב ה-SVD"], a: 0,
      why: "PCA מחפש שונות מקסימלית. שונות תלויה ביחידות, אז בלי נרמול 'משכורת בשקלים' תנצח את 'גיל בשנים'." },
    { q: String.raw`למה Ridge מוסיף \(\lambda I\) ל-\(X^TX\)?`,
      o: ["כדי שהאימון יתכנס במספר צעדים קטן יותר", "כדי לאפס את המשקלים של features לא חשובים", "כדי להוסיף אי-לינאריות לפתרון של הרגרסיה", "כדי שהמטריצה תהיה הפיכה גם כשיש features תלויים"], a: 3,
      why: String.raw`הוספת \(\lambda\) לאלכסון מרחיקה את הערכים העצמיים מאפס. איפוס features זה דווקא התכונה של L1 (Lasso).` },
    { q: "ב-RNN, למה ערך עצמי גדול מ-1 של מטריצת המשקלים החוזרת הוא בעיה?",
      o: ["כי הגרדיאנטים מוכפלים בה שוב ושוב ומתפוצצים", "כי הרשת לומדת לאט מדי בצעדים הראשונים", "כי המטריצה הופכת לסינגולרית ואין לה הופכית", "זו לא בעיה: זה מגדיל את הזיכרון של הרשת"], a: 0,
      why: String.raw`ב-backprop through time מכפילים בערך \(W^T\) בכל צעד. \(\lambda^{100}\) עם \(\lambda>1\) מתפוצץ, ועם \(\lambda<1\) נעלם. זו המוטיבציה ל-LSTM ול-gradient clipping.` },
  ],
  open: [
    { q: "הסבר מה זה PCA, איך מחשבים אותו ומתי לא כדאי להשתמש בו.",
      a: String.raw`<p><b>מה:</b> הורדת מימד לינארית שמוצאת את הכיוונים בהם השונות של הנתונים מקסימלית, ומקרינה עליהם.</p>
      <p><b>איך:</b> ממרכזים (ובדרך כלל מנרמלים), מחשבים covariance, מוצאים eigenvectors (או SVD ישירות על הנתונים, יציב יותר נומרית), שומרים את \(k\) הראשונים לפי explained variance (למשל 95%).</p>
      <p><b>מתי לא:</b> כשהמבנה לא-לינארי (אז t-SNE/UMAP להצגה, או autoencoder); כשצריך interpretability, כי הרכיבים הם צירופים של כל ה-features; כשהכיוון עם השונות הקטנה הוא דווקא זה שמפריד בין המחלקות (PCA לא מסתכל על ה-label).</p>` },
    { q: "איך היית מוצא את 10 המסמכים הכי דומים ל-query מתוך 100 מיליון embeddings?",
      a: String.raw`<p>חישוב cosine מול כל 100 מיליון (brute force) הוא \(O(N\cdot d)\) לכל query. איטי מדי לזמן אמת.</p>
      <p>הפתרון: <b>Approximate Nearest Neighbors</b>, למשל HNSW (גרף), IVF (חלוקה לאשכולות ובדיקת הקרובים בלבד), ו-Product Quantization לדחיסת הווקטורים. ספריות: FAISS, ScaNN; או vector DB כמו Milvus, Qdrant, pgvector.</p>
      <p>מנרמלים את כל הווקטורים לאורך 1 מראש, ואז cosine = inner product. מודדים <b>recall@k</b> מול brute force כדי לכוונן את הטרייד-אוף בין דיוק ל-latency.</p>` },
    { q: "מה ההבדל בין eigen-decomposition ל-SVD?",
      a: String.raw`<p>Eigen-decomposition (\(A = Q\Lambda Q^{-1}\)) מוגדר רק למטריצות ריבועיות, ולא תמיד קיים. SVD (\(A = U\Sigma V^T\)) קיים <b>לכל</b> מטריצה, והערכים הסינגולריים תמיד אי-שליליים.</p>
      <p>הקשר: הערכים הסינגולריים של \(A\) הם השורשים של הערכים העצמיים של \(A^TA\), ו-\(V\) הם הווקטורים העצמיים שלה. לכן PCA עושים בפועל עם SVD על הנתונים הממורכזים.</p>` },
  ],
});

/* ---------- widget: PCA on a correlated 2D cloud ---------- */
G.widget("pca", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>PCA חי</h3>
    <div class="sub">שנה את המתאם ואת הפיזור. הקו הכחול הוא הרכיב הראשי הראשון, הכתום הוא השני. אורכם פרופורציוני לסטיית התקן בכיוון.</div>
    <svg viewBox="0 0 400 300" role="img" aria-label="ענן נקודות עם הרכיבים הראשיים"></svg>
    <div class="ctrl">
      <label>מתאם \(\rho\) <input type="range" min="-0.95" max="0.95" step="0.05" value="0.7" data-k="rho"><output></output></label>
      <label>יחס פיזור \(\sigma_y/\sigma_x\) <input type="range" min="0.3" max="2" step="0.1" value="1" data-k="ratio"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="l1"></b><small>\(\lambda_1\)</small></div>
      <div class="stat"><b data-s="l2"></b><small>\(\lambda_2\)</small></div>
      <div class="stat"><b data-s="evr"></b><small>שונות מוסברת ב-PC1</small></div>
      <div class="stat"><b data-s="ang"></b><small>זווית PC1</small></div>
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
      ? "כמעט כל המידע בכיוון אחד: אפשר לרדת למימד 1 בלי להפסיד הרבה."
      : evr < 0.6
        ? "השונות מתחלקת כמעט שווה בשני הכיוונים: הורדת מימד כאן תאבד הרבה מידע."
        : "רוב המידע ב-PC1, אבל PC2 עדיין תורם. ההחלטה תלויה בכמה אובדן מותר.";
  }
  inputs.forEach(i => i.addEventListener("input", draw));
  draw();
});
