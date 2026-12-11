/* Chapter 7: Deep learning */
G.chapter({
  id: "deep",
  group: "ml",
  title: "Deep Learning ו-Transformers",
  sub: "רשתות, אקטיבציות, נרמול, CNN, RNN, Attention, LLMs, fine-tuning ואימון על GPU",
  intro: String.raw`מ-perceptron ועד LLM. הדגש כאן הוא על מה ש-ML Engineer צריך: להבין את הארכיטקטורות מספיק כדי לאמן, לדבג ולהגיש אותן, ולדעת מה עולה זיכרון וזמן.`,
  html: String.raw`
  <h2>רשת נוירונים בסיסית</h2>
  <div class="concept">
    <div class="math">\[ h^{(1)} = \phi(W^{(1)}x + b^{(1)}) \qquad h^{(2)} = \phi(W^{(2)}h^{(1)} + b^{(2)}) \qquad \dots \qquad \hat y = \text{softmax}(W^{(L)}h^{(L-1)}) \]</div>
    <p>כל שכבה: טרנספורמציה לינארית ואז אי-לינאריות \(\phi\). <b>בלי</b> האי-לינאריות, כל הרשת קורסת לטרנספורמציה לינארית אחת, לא משנה כמה שכבות. <b>Universal approximation</b>: רשת עם שכבה נסתרת אחת רחבה מספיק יכולה לקרב כל פונקציה רציפה, אבל עומק מאפשר לעשות את זה עם הרבה פחות פרמטרים.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>אקטיבציה</th><th>איפה</th><th>הערה</th></tr></thead>
      <tbody>
        <tr><td><b>ReLU</b></td><td>ברירת מחדל בשכבות נסתרות</td><td>זול, לא דועך. "dead ReLU": נוירון שתמיד מקבל קלט שלילי ולא לומד.</td></tr>
        <tr><td><b>GELU / SiLU</b></td><td>Transformers</td><td>גרסאות חלקות של ReLU.</td></tr>
        <tr><td><b>Sigmoid</b></td><td>פלט בינארי, gates</td><td>לא בשכבות נסתרות עמוקות.</td></tr>
        <tr><td><b>Softmax</b></td><td>פלט רב-מחלקתי, attention</td><td>הופך logits להתפלגות.</td></tr>
        <tr><td><b>Tanh</b></td><td>RNN</td><td>ממורכז סביב 0.</td></tr>
      </tbody>
    </table></div>
  </div>

  <div class="concept">
    <h3>מה גורם לרשת עמוקה להתאמן</h3>
    <ul class="tight">
      <li><b>אתחול</b>: He (ל-ReLU) או Xavier/Glorot, כדי שהשונות של האקטיבציות לא תתפוצץ או תיעלם לאורך השכבות.</li>
      <li><b>BatchNorm</b>: מנרמל כל feature לפי הסטטיסטיקה של ה-batch. מאיץ אימון ב-CNN. באינפרנס משתמש בממוצע נע, ולכן <code>model.eval()</code> חובה. רגיש ל-batch קטן.</li>
      <li><b>LayerNorm</b>: מנרמל לפי ה-features של כל דוגמה בנפרד. לא תלוי ב-batch, ולכן הסטנדרט ב-Transformers וב-RNN.</li>
      <li><b>Residual connections</b> (ResNet): \(y = x + F(x)\). הגרדיאנט זורם ישירות דרך ה-"+", ולכן אפשר לאמן מאות שכבות. כל Transformer בנוי מהן.</li>
      <li><b>Dropout</b>, <b>weight decay</b>, <b>gradient clipping</b>, <b>LR warmup</b>.</li>
    </ul>
  </div>

  <h2>CNN: רשתות קונבולוציה</h2>
  <div class="concept">
    <p>במקום לחבר כל פיקסל לכל נוירון, מחליקים <b>פילטר קטן</b> (למשל \(3\times3\)) על כל התמונה. שני רעיונות: <b>local connectivity</b> (תכונות מקומיות) ו-<b>weight sharing</b> (אותו פילטר בכל מקום ⇒ translation equivariance ומעט פרמטרים).</p>
    <div class="math">\[ \text{output size} = \left\lfloor\frac{W - K + 2P}{S}\right\rfloor + 1 \]</div>
    <p>\(W\) גודל הקלט, \(K\) גודל הפילטר, \(P\) padding, \(S\) stride. <b>Pooling</b> מקטין רזולוציה. שכבות עמוקות "רואות" אזור גדול יותר (receptive field), ולומדות היררכיה: קצוות ← צורות ← חלקי אובייקטים ← אובייקטים.</p>
    <div class="note ee"><b>מהתואר בחשמל:</b> זו בדיוק הקונבולוציה מעיבוד אותות (טכנית cross-correlation, בלי היפוך הגרעין). פילטר שלומד לזהות קצוות הוא high-pass filter, ו-stride הוא decimation. ההבדל: כאן המקדמים של ה-FIR <b>נלמדים</b>.</div>
  </div>
  <div data-ex="conv"></div>
  <div data-ex="convp"></div>

  <h2>RNN ו-LSTM</h2>
  <div class="concept">
    <p>RNN מעבד רצף צעד אחר צעד עם מצב נסתר: \(h_t = \tanh(W_h h_{t-1} + W_x x_t)\). הבעיות: לא ניתן למקבל בזמן, ו-vanishing/exploding gradients ברצפים ארוכים.</p>
    <p><b>LSTM / GRU</b> מוסיפים "שערים" (gates) ותא זיכרון שמעבירים מידע לאורך זמן כמעט בלי דעיכה. היום ברוב המקרים הוחלפו ב-Transformers, אבל עדיין קיימים ב-time series וב-edge.</p>
  </div>

  <h2>Attention ו-Transformers</h2>
  <div class="concept">
    <h3>Self-Attention</h3>
    <div class="math">\[ \text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V \]</div>
    <p>כל טוקן מייצר שלושה וקטורים: <b>Query</b> ("מה אני מחפש"), <b>Key</b> ("מה יש לי להציע"), <b>Value</b> ("התוכן שלי"). ה-attention של טוקן הוא ממוצע משוקלל של ה-Values של כל הטוקנים, כשהמשקל הוא הדמיון (dot product) בין ה-Query שלו ל-Key שלהם.</p>
    <ul class="tight">
      <li><b>למה \(\sqrt{d_k}\)?</b> מכפלה סקלרית של וקטורים אקראיים במימד \(d\) גדלה כמו \(\sqrt d\). בלי הנרמול ה-softmax רווי (כמעט one-hot) והגרדיאנטים זעירים.</li>
      <li><b>Multi-head</b>: כמה attentions במקביל במימד קטן, כל אחד לומד סוג קשר אחר (תחביר, coreference…).</li>
      <li><b>Positional encoding</b>: attention לא יודע סדר, אז מוסיפים מידע על מיקום (sinusoidal, learned, RoPE).</li>
      <li><b>סיבוכיות</b>: \(O(n^2 d)\) באורך הרצף \(n\). זה מה שמגביל את ה-context window. FlashAttention לא משנה את ה-\(n^2\) אבל חוסך גישות לזיכרון.</li>
      <li><b>Causal mask</b>: במודל שמייצר טקסט, טוקן רואה רק את מה שלפניו.</li>
    </ul>
  </div>
  <div data-widget="softmax"></div>
  <div class="concept">
    <h3>שלוש משפחות</h3>
    <ul class="tight">
      <li><b>Encoder-only</b> (BERT): רואה את כל הרצף בשני הכיוונים. סיווג, NER, embeddings לחיפוש.</li>
      <li><b>Decoder-only</b> (GPT, Llama, Claude): causal, מייצר טוקן אחר טוקן. כל ה-LLM-ים הגדולים היום.</li>
      <li><b>Encoder-decoder</b> (T5, המקורי מ-"Attention is All You Need"): תרגום, סיכום.</li>
    </ul>
  </div>
  <div data-ex="attn"></div>

  <h2>LLMs בפועל</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Tokenization</b>: BPE / SentencePiece. טקסט ← טוקנים (תת-מילים). עברית בדרך כלל "עולה" יותר טוקנים מאנגלית.</li>
      <li><b>Pre-training</b>: next-token prediction על טריליוני טוקנים. <b>SFT</b>: fine-tuning על דוגמאות הוראה-תשובה. <b>RLHF / DPO</b>: יישור לפי העדפות אנושיות.</li>
      <li><b>Inference</b>: שני שלבים. <b>prefill</b> (מעבד את כל ה-prompt במקביל, compute-bound) ו-<b>decode</b> (טוקן אחד בכל פעם, memory-bound). <b>KV cache</b> שומר את ה-K וה-V של טוקנים קודמים כדי לא לחשב מחדש, ותופס הרבה זיכרון GPU.</li>
      <li><b>Sampling</b>: temperature, top-k, top-p. temperature 0 ≈ greedy.</li>
      <li><b>RAG</b>: מחפשים מסמכים רלוונטיים (embeddings + vector DB, לפעמים גם BM25 ו-reranker) ומכניסים ל-prompt. מעדכן ידע בלי אימון ומאפשר ציטוט מקורות.</li>
      <li><b>Serving</b>: vLLM / TGI / TensorRT-LLM עם continuous batching ו-PagedAttention. מדדים: TTFT (time to first token), tokens/sec, עלות ל-1M טוקנים.</li>
    </ul>
  </div>

  <h2>Transfer learning ו-fine-tuning</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Feature extraction</b>: מקפיאים את המודל המאומן ומאמנים רק ראש חדש. מהיר, מעט נתונים.</li>
      <li><b>Full fine-tuning</b>: מאמנים הכול עם LR קטן. הכי חזק, הכי יקר, סיכון ל-catastrophic forgetting.</li>
      <li><b>LoRA / PEFT</b>: מקפיאים את \(W\) ולומדים עדכון בדרגה נמוכה \(\Delta W = BA\) (\(r \ll d\)). פחות מ-1% מהפרמטרים, אפשר להחליף adapters לכל לקוח. <b>QLoRA</b>: אותו דבר על מודל מכווץ ל-4 ביט.</li>
    </ul>
  </div>

  <h2>אימון על GPU: מה ML Engineer צריך לדעת</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>זיכרון באימון</b> ≈ משקלים + גרדיאנטים + מצב ה-optimizer (Adam: עוד שני וקטורים בגודל המודל) + אקטיבציות. כלל אצבע ל-Adam ב-mixed precision: כ-16 בייט לפרמטר לפני אקטיבציות. מודל של 7B ⇒ כ-112GB.</li>
      <li><b>Mixed precision</b> (fp16/bf16): פי 2 פחות זיכרון ומהיר יותר על Tensor Cores. bf16 עדיף כי יש לו אותו טווח כמו fp32.</li>
      <li><b>Gradient accumulation</b>: batch גדול בלי זיכרון גדול. <b>Activation checkpointing</b>: מחשבים מחדש אקטיבציות ב-backward במקום לשמור.</li>
      <li><b>Data parallel (DDP)</b>: עותק של המודל בכל GPU, כל אחד על חלק מה-batch, all-reduce על הגרדיאנטים. <b>FSDP / ZeRO</b>: מפצלים גם את המשקלים ומצב ה-optimizer. <b>Tensor / pipeline parallel</b>: מפצלים את המודל עצמו כשהוא לא נכנס ל-GPU אחד.</li>
      <li><b>Inference optimization</b>: quantization (int8/int4), distillation (מודל קטן לומד ממודל גדול), pruning, batching, ONNX/TensorRT.</li>
      <li><b>Data loading</b>: לעתים קרובות צוואר הבקבוק הוא ה-CPU שמכין נתונים, לא ה-GPU. <code>num_workers</code>, prefetch, פורמטים כמו Parquet/WebDataset. אם ה-GPU utilization נמוך, תתחיל משם.</li>
    </ul>
  </div>
  `,
  exercises: {
    conv: {
      title: "גודל הפלט של קונבולוציה",
      task: String.raw`<p>קלט \(64\times64\), פילטר \(5\times5\), stride 2, padding 2. מה הרוחב של הפלט?</p>`,
      answer: 32, tol: 0, placeholder: "מספר",
      solution: String.raw`<p>\(\lfloor(64 - 5 + 4)/2\rfloor + 1 = \lfloor 31.5\rfloor + 1 = 32\).</p>`,
    },
    convp: {
      title: "פרמטרים בשכבת קונבולוציה",
      task: String.raw`<p><code>Conv2d(in=64, out=128, kernel=3)</code> עם bias. כמה פרמטרים?</p>`,
      answer: 73856, tol: 0, placeholder: "מספר",
      hint: String.raw`<p>לכל פילטר יציאה יש גרעין \(3\times3\) על <b>כל</b> 64 ערוצי הכניסה, ועוד bias.</p>`,
      solution: String.raw`<p>\(3\cdot3\cdot64\cdot128 + 128 = 73{,}728 + 128 = 73{,}856\). לא תלוי בגודל התמונה, וזה הכוח של weight sharing. שכבת Linear על תמונה \(32\times32\times64\) ל-128 הייתה צריכה כ-8.4 מיליון.</p>`,
    },
    attn: {
      title: "עלות ה-attention",
      task: String.raw`<p>מגדילים את ה-context מ-2,000 ל-8,000 טוקנים. פי כמה גדל הזיכרון של מטריצת ה-attention \(QK^T\) (לכל head)?</p>`,
      answer: 16, tol: 0,
      solution: String.raw`<p>המטריצה היא \(n\times n\). פי 4 באורך ⇒ פי \(4^2 = 16\). לעומת זאת ה-KV cache גדל לינארית: פי 4.</p>`,
    },
  },
  quiz: [
    { q: "מה קורה לרשת עמוקה בלי פונקציות אקטיבציה לא לינאריות?",
      o: ["היא מתאמנת מהר יותר בגלל גרדיאנטים פשוטים", "היא שקולה לטרנספורמציה לינארית אחת", "היא עושה overfit כי אין לה רגולריזציה", "היא לא מתכנסת כי ה-loss לא קמור"], a: 1,
      why: String.raw`הרכבה של פונקציות לינאריות היא לינארית: \(W_2(W_1x) = (W_2W_1)x\). כל העומק מתבזבז.` },
    { q: String.raw`למה מחלקים ב-\(\sqrt{d_k}\) ב-attention?`,
      o: ["כדי לחסוך זיכרון במטריצת ה-attention", "כדי לנרמל את ה-Values לאורך 1", "כדי שה-softmax לא יהיה רווי כשהמכפלות גדולות", "כדי שסכום המשקלים בכל שורה יהיה 1"], a: 2,
      why: String.raw`שונות המכפלה הסקלרית גדלה עם \(d\). ערכים גדולים ⇒ softmax כמעט one-hot ⇒ גרדיאנטים זעירים.` },
    { q: "למה Transformers משתמשים ב-LayerNorm ולא ב-BatchNorm?",
      o: ["LayerNorm לא תלוי ב-batch ועובד אותו דבר באימון ובאינפרנס", "BatchNorm לא נתמך על GPU בחישוב של attention", "LayerNorm מהיר פי 10 כי אין לו פרמטרים נלמדים", "BatchNorm גורם ל-overfitting בטקסט אבל לא בתמונות"], a: 0,
      why: "BatchNorm מחשב סטטיסטיקות על ה-batch, בעייתי עם batches קטנים, רצפים באורכים שונים, ובאינפרנס של טוקן בודד." },
    { q: "מה ה-KV cache חוסך באינפרנס של LLM?",
      o: ["את הזיכרון של משקלי המודל על ה-GPU", "את חישוב ה-softmax בשכבה האחרונה", "את ה-tokenization של ה-prompt בכל צעד", "חישוב מחדש של K ו-V לכל הטוקנים הקודמים"], a: 3,
      why: "בכל צעד decode נוסף טוקן אחד. בלי cache היינו מחשבים K ו-V לכל הרצף מחדש. המחיר: זיכרון שגדל עם אורך ה-context ומספר הבקשות." },
    { q: "מה LoRA עושה?",
      o: ["מכווץ את המודל ל-4 ביט כדי שייכנס ל-GPU", "מקפיא את המשקלים ולומד עדכון בדרגה נמוכה", "מוסיף שכבות חדשות בסוף ומאמן רק אותן", "מאמן מחדש מאפס עם פחות נתונים ופחות פרמטרים"], a: 1,
      why: String.raw`\(W' = W + BA\), עם \(A, B\) צרים. חוסך זיכרון של גרדיאנטים ו-optimizer, ומאפשר הרבה adapters על מודל בסיס אחד. כיווץ ל-4 ביט זה QLoRA (בנוסף).` },
    { q: "ה-GPU utilization באימון הוא 30%. מה הכי סביר לבדוק קודם?",
      o: ["להחליף ל-GPU חזק יותר עם יותר זיכרון", "להגדיל את ה-learning rate כדי לנצל את ה-GPU", "את ה-data loading: ה-CPU לא מכין batches מספיק מהר", "להוסיף שכבות כדי שיהיה ל-GPU יותר חישוב"], a: 2,
      why: "GPU שמחכה לנתונים הוא הבעיה הנפוצה ביותר. num_workers, prefetch, פורמט נתונים, augmentation על GPU. GPU חזק יותר רק יחכה יותר." },
  ],
  open: [
    { q: "הסבר איך עובד Transformer, מהטוקנים ועד הפלט.",
      a: String.raw`<p><b>קלט:</b> טקסט ← טוקנים ← embeddings + מידע על מיקום.</p>
      <p><b>בלוק</b> (חוזר \(N\) פעמים): multi-head self-attention (כל טוקן אוסף מידע מטוקנים אחרים לפי דמיון Q·K) ← residual + LayerNorm ← MLP שפועל על כל טוקן בנפרד ← residual + LayerNorm.</p>
      <p><b>פלט</b> (ב-decoder): הקרנה לגודל ה-vocabulary ← softmax ← התפלגות על הטוקן הבא. ייצור = דגימה, הוספה לקלט, חזרה (עם KV cache).</p>
      <p>יתרונות על RNN: מקבילי לגמרי באימון, ומחבר כל שני טוקנים ישירות בלי תלות במרחק. מחיר: \(O(n^2)\) באורך הרצף.</p>` },
    { q: "צריך לבנות מסווג לפניות שירות לקוחות בעברית עם 5,000 דוגמאות מתויגות. מה הגישה?",
      a: String.raw`<ol class="tight"><li><b>Baseline</b>: TF-IDF + logistic regression. מהיר, ויש מספר להשוות אליו.</li>
      <li><b>Embeddings</b> ממודל רב-לשוני או עברי (למשל multilingual-e5, או AlephBERT/HeBERT) + מסווג פשוט. בדרך כלל קפיצה גדולה במעט עבודה.</li>
      <li><b>Fine-tuning</b> של encoder קטן על 5,000 הדוגמאות, עם LoRA אם רוצים לחסוך.</li>
      <li><b>LLM zero/few-shot</b> כהשוואה וליצירת labels נוספים, אבל לייצור: עלות ו-latency.</li></ol>
      <p>מדדים: F1 לכל קטגוריה (macro-F1 אם יש חוסר איזון), confusion matrix כדי לראות אילו קטגוריות מתבלבלות. בייצור: latency, ניטור drift בהתפלגות הקטגוריות.</p>` },
    { q: "מודל של 13B פרמטרים צריך לרוץ באינפרנס. כמה זיכרון GPU צריך, ואיך אפשר להקטין?",
      a: String.raw`<p>משקלים ב-fp16: \(13\text{B}\times2 = 26\)GB. ועוד KV cache שתלוי באורך ה-context ובמספר הבקשות המקבילות (יכול להגיע לעשרות GB), ועוד overhead.</p>
      <p><b>הקטנה:</b> quantization ל-int8 (13GB) או int4 (כ-7GB) עם אובדן איכות קטן (GPTQ, AWQ); KV cache ב-int8; PagedAttention כדי לא לבזבז זיכרון; tensor parallelism על כמה GPUs; distillation למודל קטן יותר אם המשימה צרה.</p>` },
  ],
});

/* ---------- widget: softmax temperature ---------- */
G.widget("softmax", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Softmax ו-Temperature</h3>
    <div class="sub">אותם logits, טמפרטורה שונה. \(T\) נמוך ⇒ כמעט argmax (בטוח, חוזר על עצמו). \(T\) גבוה ⇒ קרוב לאחיד (יצירתי, אקראי). זה גם מה שקורה ב-attention כשלא מחלקים ב-\(\sqrt{d}\): הערכים גדולים, וזה כמו \(T\) קטן מאוד.</div>
    <svg viewBox="0 0 400 190" role="img" aria-label="התפלגות softmax"></svg>
    <div class="ctrl">
      <label>Temperature \(T\) <input type="range" min="0.1" max="3" step="0.05" value="1"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="top"></b><small>הסתברות הטוקן המוביל</small></div>
      <div class="stat"><b data-s="ent"></b><small>Entropy (ביטים)</small></div>
    </div>`;
  const words = ["the", "a", "my", "this", "our", "every"];
  const logits = [3.2, 2.5, 1.6, 1.2, 0.4, -0.5];
  const svg = el.querySelector("svg"), inp = el.querySelector("input");
  const q = (k) => el.querySelector(`[data-s="${k}"]`);
  function draw() {
    const T = +inp.value;
    inp.nextElementSibling.textContent = T.toFixed(2);
    const m = Math.max(...logits.map(l => l / T));
    const ex = logits.map(l => Math.exp(l / T - m));
    const s = ex.reduce((a, b) => a + b, 0);
    const p = ex.map(e => e / s);
    const bw = 400 / words.length;
    svg.innerHTML = p.map((v, i) => {
      const h = v * 150;
      return `<rect x="${i * bw + 10}" y="${160 - h}" width="${bw - 20}" height="${h}" rx="5" fill="var(--accent)" opacity="${0.45 + 0.55 * v / Math.max(...p)}"/>
        <text x="${i * bw + bw / 2}" y="${155 - h}" class="d-small" text-anchor="middle" direction="ltr">${(v * 100).toFixed(0)}%</text>
        <text x="${i * bw + bw / 2}" y="180" class="d-label" text-anchor="middle" direction="ltr">${words[i]}</text>`;
    }).join("");
    q("top").textContent = (p[0] * 100).toFixed(0) + "%";
    q("ent").textContent = (-p.reduce((a, v) => a + (v > 0 ? v * Math.log2(v) : 0), 0)).toFixed(2);
  }
  inp.addEventListener("input", draw);
  draw();
});
