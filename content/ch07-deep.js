/* Chapter 7: Deep learning */
G.chapter({
  id: "deep",
  group: "ml",
  title: "Deep Learning and Transformers",
  sub: "Networks, activations, normalization, CNNs, RNNs, attention, LLMs, fine-tuning and GPU training",
  intro: String.raw`From the perceptron to the LLM. The focus here is on what an ML Engineer needs: understanding the architectures well enough to train, debug and serve them, and knowing what costs memory and time.`,
  html: String.raw`
  <h2>A basic neural network</h2>
  <div class="concept">
    <div class="math">\[ h^{(1)} = \phi(W^{(1)}x + b^{(1)}) \qquad h^{(2)} = \phi(W^{(2)}h^{(1)} + b^{(2)}) \qquad \dots \qquad \hat y = \text{softmax}(W^{(L)}h^{(L-1)}) \]</div>
    <p>Each layer: a linear transformation followed by a non-linearity \(\phi\). <b>Without</b> the non-linearity, the whole network collapses into a single linear transformation, no matter how many layers. <b>Universal approximation</b>: a network with one wide enough hidden layer can approximate any continuous function, but depth lets you do it with far fewer parameters.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Activation</th><th>Where</th><th>Note</th></tr></thead>
      <tbody>
        <tr><td><b>ReLU</b></td><td>Default in hidden layers</td><td>Cheap, doesn't decay. "Dead ReLU": a neuron that always gets negative input and stops learning.</td></tr>
        <tr><td><b>GELU / SiLU</b></td><td>Transformers</td><td>Smooth versions of ReLU.</td></tr>
        <tr><td><b>Sigmoid</b></td><td>Binary output, gates</td><td>Not in deep hidden layers.</td></tr>
        <tr><td><b>Softmax</b></td><td>Multi-class output, attention</td><td>Turns logits into a distribution.</td></tr>
        <tr><td><b>Tanh</b></td><td>RNN</td><td>Centered around 0.</td></tr>
      </tbody>
    </table></div>
  </div>

  <div class="concept">
    <h3>What makes a deep network trainable</h3>
    <ul class="tight">
      <li><b>Initialization</b>: He (for ReLU) or Xavier/Glorot, so the variance of the activations doesn't explode or vanish across layers.</li>
      <li><b>BatchNorm</b>: normalizes each feature using the batch statistics. Speeds up CNN training. At inference it uses a running average, so <code>model.eval()</code> is a must. Sensitive to small batches.</li>
      <li><b>LayerNorm</b>: normalizes over the features of each example separately. Independent of the batch, so it is the standard in Transformers and RNNs.</li>
      <li><b>Residual connections</b> (ResNet): \(y = x + F(x)\). The gradient flows straight through the "+", so you can train hundreds of layers. Every Transformer is built from them.</li>
      <li><b>Dropout</b>, <b>weight decay</b>, <b>gradient clipping</b>, <b>LR warmup</b>.</li>
    </ul>
  </div>

  <h2>CNNs: convolutional networks</h2>
  <div class="concept">
    <p>Instead of connecting every pixel to every neuron, slide a <b>small filter</b> (say \(3\times3\)) over the whole image. Two ideas: <b>local connectivity</b> (local features) and <b>weight sharing</b> (the same filter everywhere ⇒ translation equivariance and few parameters).</p>
    <div class="math">\[ \text{output size} = \left\lfloor\frac{W - K + 2P}{S}\right\rfloor + 1 \]</div>
    <p>\(W\) is the input size, \(K\) the filter size, \(P\) the padding, \(S\) the stride. <b>Pooling</b> reduces resolution. Deeper layers "see" a larger area (the receptive field), and learn a hierarchy: edges → shapes → object parts → objects.</p>
    <div class="note ee"><b>From your EE degree:</b> this is exactly the convolution from signal processing (technically cross-correlation, without flipping the kernel). A filter that learns to detect edges is a high-pass filter, and stride is decimation. The difference: here the FIR coefficients are <b>learned</b>.</div>
  </div>
  <div data-ex="conv"></div>
  <div data-ex="convp"></div>

  <h2>RNNs and LSTMs</h2>
  <div class="concept">
    <p>An RNN processes a sequence step by step with a hidden state: \(h_t = \tanh(W_h h_{t-1} + W_x x_t)\). The problems: it can't be parallelized over time, and vanishing/exploding gradients on long sequences.</p>
    <p><b>LSTM / GRU</b> add "gates" and a memory cell that carry information over time with almost no decay. Today they have mostly been replaced by Transformers, but they still live on in time series and on the edge.</p>
  </div>

  <h2>Attention and Transformers</h2>
  <div class="concept">
    <h3>Self-attention</h3>
    <div class="math">\[ \text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V \]</div>
    <p>Each token produces three vectors: a <b>Query</b> ("what I'm looking for"), a <b>Key</b> ("what I have to offer") and a <b>Value</b> ("my content"). A token's attention output is a weighted average of all the tokens' Values, where the weight is the similarity (dot product) between its Query and their Keys.</p>
    <ul class="tight">
      <li><b>Why \(\sqrt{d_k}\)?</b> The dot product of random vectors in dimension \(d\) grows like \(\sqrt d\). Without the scaling the softmax saturates (almost one-hot) and the gradients are tiny.</li>
      <li><b>Multi-head</b>: several attentions in parallel in a smaller dimension, each learning a different kind of relationship (syntax, coreference…).</li>
      <li><b>Positional encoding</b>: attention doesn't know order, so position information is added (sinusoidal, learned, RoPE).</li>
      <li><b>Complexity</b>: \(O(n^2 d)\) in the sequence length \(n\). This is what limits the context window. FlashAttention doesn't change the \(n^2\) but saves memory traffic.</li>
      <li><b>Causal mask</b>: in a text-generating model, a token only sees what comes before it.</li>
    </ul>
  </div>
  <div data-widget="softmax"></div>
  <div class="concept">
    <h3>Three families</h3>
    <ul class="tight">
      <li><b>Encoder-only</b> (BERT): sees the whole sequence in both directions. Classification, NER, embeddings for search.</li>
      <li><b>Decoder-only</b> (GPT, Llama, Claude): causal, generates token after token. All the large LLMs today.</li>
      <li><b>Encoder-decoder</b> (T5, the original from "Attention Is All You Need"): translation, summarization.</li>
    </ul>
  </div>
  <div data-ex="attn"></div>

  <h2>LLMs in practice</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Tokenization</b>: BPE / SentencePiece. Text → tokens (sub-words). Non-English languages usually "cost" more tokens than English.</li>
      <li><b>Pre-training</b>: next-token prediction on trillions of tokens. <b>SFT</b>: fine-tuning on instruction-response examples. <b>RLHF / DPO</b>: alignment with human preferences.</li>
      <li><b>Inference</b>: two phases. <b>Prefill</b> (processes the whole prompt in parallel, compute-bound) and <b>decode</b> (one token at a time, memory-bound). The <b>KV cache</b> keeps the K and V of previous tokens so they aren't recomputed, and it takes up a lot of GPU memory.</li>
      <li><b>Sampling</b>: temperature, top-k, top-p. Temperature 0 ≈ greedy.</li>
      <li><b>RAG</b>: retrieve relevant documents (embeddings + a vector DB, sometimes also BM25 and a reranker) and put them in the prompt. Updates knowledge without training and allows citing sources.</li>
      <li><b>Serving</b>: vLLM / TGI / TensorRT-LLM with continuous batching and PagedAttention. Metrics: TTFT (time to first token), tokens/sec, cost per 1M tokens.</li>
    </ul>
  </div>

  <h2>Transfer learning and fine-tuning</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Feature extraction</b>: freeze the pretrained model and train only a new head. Fast, little data.</li>
      <li><b>Full fine-tuning</b>: train everything with a small LR. The strongest, the most expensive, and risks catastrophic forgetting.</li>
      <li><b>LoRA / PEFT</b>: freeze \(W\) and learn a low-rank update \(\Delta W = BA\) (\(r \ll d\)). Less than 1% of the parameters, and you can swap adapters per customer. <b>QLoRA</b>: the same on a model quantized to 4 bits.</li>
    </ul>
  </div>

  <h2>Training on GPUs: what an ML Engineer needs to know</h2>
  <div class="concept">
    <ul class="tight">
      <li><b>Training memory</b> ≈ weights + gradients + optimizer state (Adam: two more vectors the size of the model) + activations. A rule of thumb for Adam in mixed precision: about 16 bytes per parameter before activations. A 7B model ⇒ about 112GB.</li>
      <li><b>Mixed precision</b> (fp16/bf16): half the memory and faster on Tensor Cores. bf16 is preferred because it has the same range as fp32.</li>
      <li><b>Gradient accumulation</b>: a large batch without large memory. <b>Activation checkpointing</b>: recompute activations in the backward pass instead of storing them.</li>
      <li><b>Data parallel (DDP)</b>: a copy of the model on every GPU, each on part of the batch, with an all-reduce on the gradients. <b>FSDP / ZeRO</b>: also shard the weights and the optimizer state. <b>Tensor / pipeline parallel</b>: split the model itself when it doesn't fit on one GPU.</li>
      <li><b>Inference optimization</b>: quantization (int8/int4), distillation (a small model learns from a large one), pruning, batching, ONNX/TensorRT.</li>
      <li><b>Data loading</b>: the bottleneck is often the CPU preparing data, not the GPU. <code>num_workers</code>, prefetching, formats like Parquet/WebDataset. If GPU utilization is low, start there.</li>
    </ul>
  </div>
  `,
  exercises: {
    conv: {
      title: "Convolution output size",
      task: String.raw`<p>A \(64\times64\) input, a \(5\times5\) filter, stride 2, padding 2. What is the output width?</p>`,
      answer: 32, tol: 0, placeholder: "number",
      solution: String.raw`<p>\(\lfloor(64 - 5 + 4)/2\rfloor + 1 = \lfloor 31.5\rfloor + 1 = 32\).</p>`,
    },
    convp: {
      title: "Parameters in a convolution layer",
      task: String.raw`<p><code>Conv2d(in=64, out=128, kernel=3)</code> with bias. How many parameters?</p>`,
      answer: 73856, tol: 0, placeholder: "number",
      hint: String.raw`<p>Each output filter has a \(3\times3\) kernel over <b>all</b> 64 input channels, plus a bias.</p>`,
      solution: String.raw`<p>\(3\cdot3\cdot64\cdot128 + 128 = 73{,}728 + 128 = 73{,}856\). It doesn't depend on the image size, and that is the power of weight sharing. A Linear layer from a \(32\times32\times64\) image to 128 would need about 8.4 million.</p>`,
    },
    attn: {
      title: "The cost of attention",
      task: String.raw`<p>The context grows from 2,000 to 8,000 tokens. By what factor does the memory of the attention matrix \(QK^T\) grow (per head)?</p>`,
      answer: 16, tol: 0,
      solution: String.raw`<p>The matrix is \(n\times n\). 4× the length ⇒ \(4^2 = 16\)×. The KV cache, by contrast, grows linearly: 4×.</p>`,
    },
  },
  quiz: [
    { q: "What happens to a deep network without non-linear activation functions?",
      o: ["It trains faster because the gradients are simpler", "It is equivalent to a single linear transformation", "It overfits because it has no regularization", "It doesn't converge because the loss is not convex"], a: 1,
      why: String.raw`A composition of linear functions is linear: \(W_2(W_1x) = (W_2W_1)x\). All the depth is wasted.` },
    { q: String.raw`Why divide by \(\sqrt{d_k}\) in attention?`,
      o: ["To save memory in the large attention matrix", "To normalize each Value vector to length 1", "So the softmax doesn't saturate for large dot products", "So the attention weights in each row sum to 1"], a: 2,
      why: String.raw`The variance of the dot product grows with \(d\). Large values ⇒ an almost one-hot softmax ⇒ tiny gradients.` },
    { q: "Why do Transformers use LayerNorm and not BatchNorm?",
      o: ["LayerNorm doesn't depend on the batch and behaves the same in training and inference", "BatchNorm isn't supported on GPU when computing attention", "LayerNorm is 10× faster because it has no learned parameters", "BatchNorm causes overfitting on text but not on images"], a: 0,
      why: "BatchNorm computes statistics over the batch, which is a problem with small batches, sequences of different lengths, and single-token inference." },
    { q: "What does the KV cache save during LLM inference?",
      o: ["The memory for the model weights on the GPU", "The softmax computation in the last layer", "Tokenizing the prompt at every step", "Recomputing K and V for all previous tokens"], a: 3,
      why: "Each decode step adds one token. Without a cache we would recompute K and V for the whole sequence. The price: memory that grows with the context length and the number of requests." },
    { q: "What does LoRA do?",
      o: ["Quantizes the model to 4 bits so it fits on the GPU", "Freezes the weights and learns a low-rank update", "Adds new layers at the end and trains only those", "Retrains from scratch with less data and fewer parameters"], a: 1,
      why: String.raw`\(W' = W + BA\), with narrow \(A, B\). It saves gradient and optimizer memory, and allows many adapters on one base model. Quantizing to 4 bits is QLoRA (on top of that).` },
    { q: "GPU utilization during training is 30%. What is most worth checking first?",
      o: ["Switch to a stronger GPU with more memory", "Raise the learning rate to use the GPU better", "Data loading: the CPU isn't preparing batches fast enough", "Add layers so the GPU has more to compute"], a: 2,
      why: "A GPU waiting for data is the most common problem. num_workers, prefetching, the data format, augmentation on the GPU. A stronger GPU would just wait longer." },
  ],
  open: [
    { q: "Explain how a Transformer works, from the tokens to the output.",
      a: String.raw`<p><b>Input:</b> text → tokens → embeddings + position information.</p>
      <p><b>Block</b> (repeated \(N\) times): multi-head self-attention (each token gathers information from other tokens by Q·K similarity) → residual + LayerNorm → an MLP applied to each token separately → residual + LayerNorm.</p>
      <p><b>Output</b> (in a decoder): a projection to the vocabulary size → softmax → a distribution over the next token. Generation = sample, append to the input, repeat (with a KV cache).</p>
      <p>Advantages over an RNN: fully parallel in training, and it connects any two tokens directly regardless of distance. The price: \(O(n^2)\) in the sequence length.</p>` },
    { q: "You need to build a classifier for customer service tickets in Hebrew with 5,000 labeled examples. What is your approach?",
      a: String.raw`<ol class="tight"><li><b>Baseline</b>: TF-IDF + logistic regression. Fast, and gives you a number to compare against.</li>
      <li><b>Embeddings</b> from a multilingual or Hebrew model (for example multilingual-e5, or AlephBERT/HeBERT) + a simple classifier. Usually a big jump for little work.</li>
      <li><b>Fine-tuning</b> a small encoder on the 5,000 examples, with LoRA if you want to save resources.</li>
      <li><b>LLM zero/few-shot</b> as a comparison and to generate extra labels, but for production: cost and latency.</li></ol>
      <p>Metrics: F1 per category (macro-F1 if there is imbalance), a confusion matrix to see which categories get confused. In production: latency, and monitoring drift in the category distribution.</p>` },
    { q: "A 13B-parameter model needs to run inference. How much GPU memory does it need, and how can you reduce it?",
      a: String.raw`<p>Weights in fp16: \(13\text{B}\times2 = 26\)GB. Plus the KV cache, which depends on the context length and the number of concurrent requests (it can reach tens of GB), plus overhead.</p>
      <p><b>Reducing it:</b> quantization to int8 (13GB) or int4 (about 7GB) with a small quality loss (GPTQ, AWQ); an int8 KV cache; PagedAttention so memory isn't wasted; tensor parallelism across several GPUs; distillation to a smaller model if the task is narrow.</p>` },
  ],
});

/* ---------- widget: softmax temperature ---------- */
G.widget("softmax", (el) => {
  el.className = "widget";
  el.innerHTML = String.raw`
    <h3>Softmax and temperature</h3>
    <div class="sub">The same logits at a different temperature. Low \(T\) ⇒ almost argmax (confident, repetitive). High \(T\) ⇒ close to uniform (creative, random). This is also what happens in attention without dividing by \(\sqrt{d}\): the values are large, which is like a very small \(T\).</div>
    <svg viewBox="0 0 400 190" role="img" aria-label="A softmax distribution"></svg>
    <div class="ctrl">
      <label>Temperature \(T\) <input type="range" min="0.1" max="3" step="0.05" value="1"><output></output></label>
    </div>
    <div class="stats">
      <div class="stat"><b data-s="top"></b><small>Probability of the top token</small></div>
      <div class="stat"><b data-s="ent"></b><small>Entropy (bits)</small></div>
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
        <text x="${i * bw + bw / 2}" y="${155 - h}" class="d-small" text-anchor="middle">${(v * 100).toFixed(0)}%</text>
        <text x="${i * bw + bw / 2}" y="180" class="d-label" text-anchor="middle">${words[i]}</text>`;
    }).join("");
    q("top").textContent = (p[0] * 100).toFixed(0) + "%";
    q("ent").textContent = (-p.reduce((a, v) => a + (v > 0 ? v * Math.log2(v) : 0), 0)).toFixed(2);
  }
  inp.addEventListener("input", draw);
  draw();
});
