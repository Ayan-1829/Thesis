/* ===================== figs.js : diagrams for the Thesis guide (mounted by page.js on figure[data-fig]) =====================
   Every shape comes from diagram.js; D.tip(shape, text) adds the hover text shown after 1.5 s. */
const FIGS = {};
const L = D.line, R = D.rect, C = D.circle, TX = D.T;
const tipR = (x, y, w, h, label, tip, o) => D.tip(R(x, y, w, h, label, o), tip);

/* a tree: root on top, groups below, each group's items stacked under it.
   Groups and items may vary in number; long item labels wrap onto two lines.
   Each box's hover text gets its label as a heading (data-tip-h, see the TIPS code in diagram.js). */
function treeMap(root, rootTip, groups, label) {
  const n = groups.length, colW = n > 5 ? 150 : 158, gap = n > 5 ? 12 : 16, W = n * colW + (n - 1) * gap + 24;
  const maxCh = Math.floor((colW - 34) / 6.3);
  const k = [], ln = (pts) => k.push(L(pts, { cls: 'dg-thin' }));
  const head = (el, t) => { el.setAttribute('data-tip-h', String(t).replace(/\n/g, ' ')); return el; };
  const wrap = (t) => {
    if (t.includes('\n') || t.length <= maxCh) return t;
    const sp = [...t.matchAll(/ /g)].map((m) => m.index);
    if (!sp.length) return t;
    const at = sp.reduce((a, b) => (Math.abs(b - t.length / 2) < Math.abs(a - t.length / 2) ? b : a));
    return t.slice(0, at) + '\n' + t.slice(at + 1);
  };
  const cx = W / 2, mids = groups.map((_, i) => 12 + i * (colW + gap) + colW / 2);
  k.push(head(tipR(cx - 120, 8, 240, 46, root, rootTip, { cls: 'dg-fill2', tcls: 'dg-t2' }), root));
  ln([[cx, 54], [cx, 70]]); ln([[mids[0], 84], [mids[0], 70], [mids[n - 1], 70], [mids[n - 1], 84]]);
  let maxY = 0;
  groups.forEach(([g, gTip, items], i) => {
    const gx = 12 + i * (colW + gap);
    if (i > 0 && i < n - 1) ln([[mids[i], 70], [mids[i], 84]]);
    k.push(head(tipR(gx, 84, colW, 46, g, gTip, { cls: 'dg-fill1', tcls: 'dg-t2' }), g));
    const sx = gx + 12, ys = [];
    let y = 142;
    items.forEach(([t, tp]) => {
      const tw = wrap(t), h = tw.includes('\n') ? 44 : 30;
      k.push(head(tipR(gx + 26, y, colW - 26, h, tw, tp, { cls: 'dg-fill3', tcls: 'dg-s' }), t));
      ys.push(y + h / 2); y += h + 8; maxY = Math.max(maxY, y - 8);
    });
    if (ys.length) { ln([[sx, 130], [sx, ys[ys.length - 1]]]); ys.forEach((yy) => ln([[sx, yy], [gx + 26, yy]])); }
  });
  return D.svg(W, maxY + 14, label, k, { scale: 1.1 });
}

/* stacked bars that narrow (a funnel) or narrow then widen (an hourglass) */
function bars(rows, W, label) {
  const k = [], h = 40, gap = 10;
  rows.forEach(([t, tip, w, cls], i) => {
    const y = 8 + i * (h + gap);
    k.push(tipR((W - w) / 2, y, w, h, t, tip, { cls: cls || 'dg-fill1', tcls: 'dg-t2', rx: 8 }));
    if (i) k.push(L([[W / 2, y - gap], [W / 2, y]], { end: 'arrow', cls: 'dg-thin' }));
  });
  return D.svg(W, 8 + rows.length * (h + gap), label, k);
}

/* ================= Part A ================= */
FIGS['research-cycle'] = () => {
  const steps = [['Question', 'Decide exactly what you want to find out (chapter 2).'], ['Literature', 'Find out what is already known and where the gap is (chapters 3–6).'],
    ['Method', 'Plan how you will answer: data, method, baselines, metrics (chapter 7).'], ['Experiment', 'Collect the evidence carefully and reproducibly (chapter 8).'],
    ['Analysis', 'Decide what the evidence shows and how sure you are: statistics, ablation, errors.'], ['Writing', 'Explain it so others can check and build on it (chapters 10–11). New questions start the next loop.']];
  const cx = 300, cy = 196, rx = 220, ry = 150, k = [], pts = [];
  steps.forEach(([t, tip], i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / steps.length, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
    pts.push([x, y]);
    k.push(tipR(x - 64, y - 22, 128, 44, t, tip, { cls: i % 2 ? 'dg-fill3' : 'dg-fill1', tcls: 'dg-t2', rx: 22 }));
  });
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const off = Math.abs(ux) > 0.6 ? 70 : 30, off2 = Math.abs(ux) > 0.6 ? 70 : 30;
    k.push(L([[p[0] + ux * off, p[1] + uy * off], [q[0] - ux * off2, q[1] - uy * off2]], { end: 'arrow', cls: 'dg-thin' }));
  });
  k.push(TX(cx, cy - 8, 'The research', 'dg-t2'), TX(cx, cy + 12, 'cycle', 'dg-t2'));
  return D.svg(600, 392, 'The research cycle: question, literature, method, experiment, analysis, writing', k);
};

FIGS['topic-funnel'] = () => bars([
  ['Area', 'A broad field: e.g. natural language processing.', 520], ['Topic', 'A subject inside it: sentiment analysis of Bangla text.', 460],
  ['Problem', 'What is difficult or missing: models fail on code-mixed social-media comments.', 400], ['Research question', 'What exactly you will find out, with data, method, comparison and outcome.', 340],
  ['Hypothesis', 'A testable prediction (optional for exploratory or design studies).', 280, 'dg-fill3'], ['Objectives', 'The concrete steps that answer the question.', 220, 'dg-fill3']], 540, 'From a research area to objectives');

FIGS['search-strategy'] = () => {
  const k = [], box = (x, y, w, t, tip, cls) => k.push(tipR(x, y, w, 46, t, tip, { cls: cls || 'dg-fill1', tcls: 'dg-t2' }));
  box(10, 10, 170, 'Research\nquestion', 'Start from your RQ, not from a vague topic.', 'dg-fill2');
  box(220, 10, 170, 'Concepts &\nsynonyms', 'Split the RQ into 2–4 concepts and list synonyms for each.');
  box(430, 10, 170, 'Search string', 'OR inside a concept, AND between concepts, quotes for phrases.');
  box(430, 110, 170, 'Databases', 'Google Scholar, Semantic Scholar, IEEE Xplore, ACM DL, arXiv, PubMed…');
  box(220, 110, 170, 'Screen', 'Titles, then abstracts, then full texts, against your criteria (chapter 4).');
  box(10, 110, 170, 'Snowball', 'Follow references backward and “Cited by” forward from the best papers.', 'dg-fill3');
  k.push(L([[180, 33], [220, 33]], { end: 'arrow' }), L([[390, 33], [430, 33]], { end: 'arrow' }), L([[515, 56], [515, 110]], { end: 'arrow' }),
    L([[430, 133], [390, 133]], { end: 'arrow' }), L([[220, 133], [180, 133]], { end: 'arrow' }),
    L([[95, 156], [95, 186], [515, 186], [515, 156]], { end: 'arrow', label: 'new keywords and papers: repeat until results saturate', at: .5, dy: 14 }));
  return D.svg(610, 214, 'A literature search strategy', k);
};

FIGS['snowball'] = () => {
  const k = [];
  k.push(tipR(220, 90, 150, 56, 'Seed paper', 'A strong, recent paper close to your question.', { cls: 'dg-fill2', tcls: 'dg-t2' }));
  [0, 1, 2].forEach((i) => {
    k.push(tipR(10, 20 + i * 70, 120, 44, 'Older paper', 'Found in the seed’s reference list (backward snowballing).', { cls: 'dg-fill3', tcls: 'dg-s' }));
    k.push(tipR(460, 20 + i * 70, 120, 44, 'Newer paper', 'Found with “Cited by” in Google Scholar or Semantic Scholar (forward snowballing).', { cls: 'dg-fill1', tcls: 'dg-s' }));
    k.push(L([[220, 118], [130, 42 + i * 70]], { end: 'arrow', cls: 'dg-thin' }), L([[460, 42 + i * 70], [370, 118]], { end: 'arrow', cls: 'dg-thin' }));
  });
  k.push(TX(70, 238, '← backward: its references', 'dg-s'), TX(520, 238, 'forward: who cites it →', 'dg-s'));
  return D.svg(590, 252, 'Backward and forward snowballing from a seed paper', k);
};

FIGS['three-pass'] = () => {
  const k = [], rows = [['Pass 1 · 5–10 min', 'Title, abstract, introduction, headings, figures, conclusion', 'Decide: relevant? read on?'],
    ['Pass 2 · about 1 hour', 'Everything except hard details; figures and tables', 'Summary in your own words; references to follow'],
    ['Pass 3 · several hours', 'Re-derive or re-implement; question assumptions', 'Strengths, weaknesses, ideas for your thesis']];
  rows.forEach(([a, b, c], i) => {
    const y = 10 + i * 78;
    k.push(tipR(10, y, 180, 60, a, ['A quick scan of the whole paper.', 'Understand the content, not every detail.', 'Only for the few papers your thesis builds on.'][i], { cls: ['dg-fill3', 'dg-fill1', 'dg-fill2'][i], tcls: 'dg-t2' }));
    k.push(R(205, y, 250, 60, b, { cls: 'dg-fill3', tcls: 'dg-s' }), L([[455, y + 30], [480, y + 30]], { end: 'arrow', cls: 'dg-thin' }), R(480, y, 200, 60, c, { cls: 'dg-fill3', tcls: 'dg-s' }));
    if (i) k.push(L([[100, y - 18], [100, y]], { end: 'arrow', cls: 'dg-thin' }));
  });
  k.push(TX(330, 246, 'read', 'dg-s'), TX(580, 246, 'outcome', 'dg-s'));
  return D.svg(690, 256, 'The three-pass method for reading a paper', k);
};

FIGS['review-funnel'] = () => bars([
  ['Scope and search', 'What the review covers and how papers were found.', 520], ['Themes', 'Sections that group and compare the work.', 450], ['Closest work', 'The few papers nearest to your thesis, compared in a table.', 380],
  ['The gap', 'What has not been done, and why it matters.', 310, 'dg-fill2'], ['Your research questions', 'How your thesis fills the gap.', 240, 'dg-fill3']], 540, 'The literature review narrows from the field to your questions');

FIGS['design-tree'] = () => treeMap('Research design', 'Chosen from the research question, not from the tool you like.', [
  ['Experimental', 'Change one thing and measure the effect, with everything else held equal.', [['Controlled experiment', 'Compare methods on the same data and protocol.'], ['Simulation', 'Experiments in a model of a system you cannot test live.']]],
  ['Design science', 'Build an artefact that solves a problem, then evaluate it.', [['Build + evaluate', 'A prototype measured with experiments or users.'], ['Case study', 'Study one real setting in depth.']]],
  ['Empirical', 'Observe what happens in the world, often at scale.', [['Data mining', 'e.g. mine repositories, logs or social media.'], ['Survey', 'Questionnaires to many people.']]],
  ['Qualitative', 'Understand experiences and reasons in depth.', [['Interviews', 'Semi-structured conversations, analysed into themes.'], ['Observation', 'Watch people work in their real context.']]]], 'Research designs');

FIGS['method-pipeline'] = () => {
  const k = [], box = (x, w, t, tip, cls) => k.push(tipR(x, 20, w, 54, t, tip, { cls: cls || 'dg-fill1', tcls: 'dg-t2' }));
  box(10, 120, 'Data', 'Source, size, labels, licence, splits.', 'dg-fill3'); box(160, 140, 'Pre-processing', 'Cleaning and transforms — the same for every method.');
  box(330, 150, 'Proposed\nmethod', 'What is new, described fully.', 'dg-fill2'); box(510, 140, 'Evaluation', 'Metrics, several runs, statistics, ablation, error analysis.');
  k.push(L([[130, 47], [160, 47]], { end: 'arrow' }), L([[300, 47], [330, 47]], { end: 'arrow' }), L([[480, 47], [510, 47]], { end: 'arrow' }));
  k.push(tipR(330, 110, 150, 44, 'Baselines', 'Trivial, classic, state-of-the-art and ablations — tuned equally.', { cls: 'dg-fill3', tcls: 'dg-t2' }));
  k.push(L([[230, 74], [230, 132], [330, 132]], { end: 'arrow', cls: 'dg-thin' }), L([[480, 132], [580, 132], [580, 74]], { end: 'arrow', cls: 'dg-thin' }));
  return D.svg(660, 166, 'An experimental pipeline with baselines', k);
};

FIGS['data-split'] = () => {
  const k = [], W = 600;
  [['Train 70%', 'The model learns from this part.', 0, 420, 'dg-fill1'], ['Validation 15%', 'For tuning and choosing models.', 420, 90, 'dg-fill3'], ['Test 15%', 'Used once, at the end.', 510, 90, 'dg-fill2']]
    .forEach(([t, tip, x, w, cls]) => k.push(tipR(x, 10, w, 40, t, tip, { cls, tcls: 'dg-s', rx: 0 })));
  k.push(TX(300, 72, '5-fold cross-validation: each fold is the test fold once', 'dg-s'));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const x = c * 120, y = 88 + r * 28;
    k.push(R(x, y, 116, 22, r === c ? 'test' : 'train', { cls: r === c ? 'dg-fill2' : 'dg-fill3', tcls: 'dg-s', rx: 3 }));
  }
  return D.svg(W, 232, 'Train/validation/test split and 5-fold cross-validation', k);
};

FIGS['thesis-hourglass'] = () => bars([
  ['Introduction', 'Broad: the field, the problem, why it matters, your questions and contributions.', 520], ['Literature review', 'Narrows: what is known, and the gap.', 420],
  ['Methodology', 'Narrowest: exactly what you did.', 300, 'dg-fill2'], ['Results', 'Narrow: what you found.', 300, 'dg-fill2'],
  ['Discussion', 'Widens: what it means, compared with earlier work, limitations.', 420], ['Conclusion', 'Broad again: answers, implications, future work.', 520]], 540, 'The hourglass shape of a thesis');

FIGS['peer-review'] = () => {
  const k = [], box = (x, y, w, t, tip, cls) => k.push(tipR(x, y, w, 44, t, tip, { cls: cls || 'dg-fill1', tcls: 'dg-t2' }));
  box(10, 10, 120, 'Submit', 'Follow the template, page limit and anonymity rules.', 'dg-fill3'); box(160, 10, 130, 'Desk check', 'The editor or chairs check scope and format; some papers are desk-rejected.');
  box(320, 10, 130, 'Peer review', 'Usually 2–4 experts review the paper.'); box(480, 10, 120, 'Decision', 'Accept, minor revision, major revision or reject.', 'dg-fill2');
  box(480, 100, 120, 'Accept', 'Prepare the camera-ready version.', 'dg-fill3'); box(320, 100, 130, 'Revise', 'Address every comment; write a point-by-point response.');
  k.push(L([[130, 32], [160, 32]], { end: 'arrow' }), L([[290, 32], [320, 32]], { end: 'arrow' }), L([[450, 32], [480, 32]], { end: 'arrow' }), L([[540, 54], [540, 100]], { end: 'arrow' }),
    L([[480, 32], [470, 32], [470, 70], [385, 70], [385, 100]], { end: 'arrow', cls: 'dg-thin' }), L([[320, 122], [290, 122], [290, 54]], { end: 'arrow', cls: 'dg-thin', label: 'resubmit', at: .7, dx: -6, anchor: 'end' }));
  return D.svg(610, 156, 'The peer-review process', k);
};

/* ================= Part B: field maps =================
   field -> sections -> subsections; sections and subsections vary in number from field to field.
   Every box has hover text: a short description, and for subsections an "Example thesis:" question. */
FIGS['map-ml'] = () => treeMap('Machine learning', "Algorithms that learn patterns from data and improve with experience. Research makes learning more accurate, data-efficient, fast, robust and fair, and explains why methods work.", [
  ['Supervised\nlearning', "Learning from examples whose correct answers (labels) are known. Most applied ML theses are supervised: the hard parts are the data, the baselines and honest evaluation.", [
    ['Classification', "Predict a category for each input: spam or not, diseased or healthy, which crop. Methods: logistic regression, random forest, gradient boosting, CNNs. Example thesis: which model best detects loan default on an imbalanced local dataset?"],
    ['Regression', "Predict a number: house price, crop yield, energy use; measured with MAE, RMSE or R². Example thesis: do gradient-boosted trees beat a neural network at predicting rice yield from weather data?"],
    ['Tabular learning', "Learning from spreadsheet-like data with numeric and categorical columns, where boosted trees are still hard to beat. Example thesis: does TabPFN match XGBoost on small medical tables with fewer than 1,000 rows?"],
    ['Imbalanced data', "When the class you care about is rare (fraud, disease), accuracy misleads. Methods: re-sampling such as SMOTE, class weights, focal loss, threshold tuning. Example thesis: which strategy best detects a disease present in 2% of records?"]]],
  ['Unsupervised &\nself-supervised', "Learning structure from data without labels: useful when labelling is slow or expensive.", [
    ['Clustering', "Group similar items without labels: k-means, DBSCAN, hierarchical clustering. Example thesis: which customer groups appear in mobile-banking transactions, and do they stay stable over a year?"],
    ['Dim. reduction', "Compress many features into a few while keeping structure: PCA, t-SNE, UMAP, autoencoders; used for visualisation and before other models. Example thesis: does UMAP before clustering separate gene-expression subtypes better than PCA?"],
    ['Self-supervised', "Pre-train on unlabelled data with a made-up task (predict hidden parts, match two views of one image), then fine-tune on a few labels. Example thesis: does contrastive pre-training on unlabelled X-rays halve the labels needed?"]]],
  ['Deep learning', "Neural networks with many layers that learn their own features: the basis of modern vision, language and speech systems.", [
    ['Architectures', "Network designs for each kind of data: CNNs for images, RNNs and transformers for sequences. Example thesis: is a small vision transformer better than a CNN of the same size on a 5,000-image dataset?"],
    ['Transfer learning', "Start from a model pretrained on a large dataset and fine-tune it on yours: the default when your data is small. Example thesis: which pretrained backbone transfers best to local plant-leaf disease images?"],
    ['Graph networks', "Graph neural networks learn from connected items: molecules, social networks, road maps. Example thesis: does a GNN predict drug–target interactions better than molecular fingerprints with a random forest?"],
    ['Efficient models', "Making models smaller and faster for phones and edge devices: pruning, quantisation, knowledge distillation. Example thesis: can distillation make a model 5× smaller with less than 1 point of accuracy loss?"]]],
  ['Learning\nwith less', "What to do when labels are few, costly or wrong, which is common with local datasets.", [
    ['Semi-supervised', "Train on a few labelled and many unlabelled examples together, e.g. pseudo-labelling or FixMatch. Example thesis: with 10% of the labels, does FixMatch reach the accuracy of full supervision?"],
    ['Active learning', "The model picks which examples a person should label next, to gain the most accuracy per label. Example thesis: does uncertainty sampling halve the labelling cost of a news classifier?"],
    ['Few-shot learning', "Learn new classes from a handful of examples, e.g. prototypical networks or prompting a large pretrained model. Example thesis: how many images per class does a fish-species classifier really need?"],
    ['Noisy labels', "Training data often has wrong labels (crowd-sourced or auto-labelled). Methods: robust losses, co-teaching, label cleaning. Example thesis: how much label noise can a crop classifier tolerate before accuracy collapses?"]]],
  ['Trustworthy ML', "Making models reliable, fair, understandable and private enough to use where mistakes hurt people.", [
    ['Robustness', "Keeping performance under distribution shift (a new hospital, a new season) and adversarial noise. Example thesis: how much does accuracy drop when a model trained on Dhaka data is tested on Sylhet data, and what reduces the drop?"],
    ['Fairness', "Checking and fixing unequal errors across groups such as gender, region or age; metrics: demographic parity, equalised odds. Example thesis: does a credit-scoring model treat rural applicants fairly, and does re-weighting fix it?"],
    ['Explainability', "Showing why a model made a prediction: SHAP, LIME, saliency maps, counterfactuals. Example thesis: do SHAP explanations agree with doctors about which features matter?"],
    ['Uncertainty', "Knowing when the model does not know: calibration, ensembles, conformal prediction. Example thesis: does conformal prediction give reliable confidence sets for a skin-lesion classifier?"],
    ['Privacy & federated', "Training without pooling raw data (federated learning) or with formal guarantees (differential privacy). Example thesis: how much accuracy does federated training across five hospitals lose compared with pooled data?"]]],
  ['Optimisation\n& AutoML', "How models are trained and tuned, and how to automate the choices.", [
    ['Training methods', "Optimisers (SGD, Adam), learning-rate schedules, regularisation, and why they converge. Example thesis: which learning-rate schedule trains a small CNN to a target accuracy in the fewest epochs?"],
    ['Hyper-parameter search', "Choosing model settings automatically: grid, random and Bayesian search, neural architecture search. Example thesis: does Bayesian optimisation find better XGBoost settings than random search on the same budget?"]]]],
  'Map of machine learning research');

FIGS['map-ai'] = () => treeMap('Artificial intelligence', "Systems that perceive, reason, plan, learn and act towards goals. Research today combines classic search and reasoning with large learned models.", [
  ['Search &\nplanning', "Finding sequences of actions that reach a goal, often within limits on time or resources.", [
    ['Heuristic search', "Search guided by an estimate of the distance to the goal: A*, beam search, local search, genetic algorithms. Example thesis: does a learned heuristic make A* expand fewer nodes on warehouse-robot routes?"],
    ['Automated planning', "Planners turn a goal and a model of the possible actions (written in PDDL) into a plan. Example thesis: can an LLM translate plain-language tasks into PDDL that a classical planner then solves correctly?"],
    ['Scheduling & CSP', "Assigning times and resources under constraints: exam timetables, staff shifts, deliveries. Methods: constraint solvers, integer programming, metaheuristics. Example thesis: does a CP-SAT model beat a genetic algorithm for a university exam timetable?"],
    ['Game playing', "Agents that play games: minimax with alpha–beta pruning, Monte Carlo tree search, self-play. Example thesis: how much stronger does MCTS get with each doubling of simulations on a traditional board game?"]]],
  ['Knowledge &\nreasoning', "Representing what is known and drawing sound conclusions, including under uncertainty.", [
    ['Knowledge graphs', "Facts stored as entities and relations, as in Wikidata. Research builds, completes and queries them. Example thesis: can link prediction fill in missing facts in a Bangla knowledge graph of historical figures?"],
    ['Logic & rules', "Formal representations and inference: rule systems, SAT and SMT solvers, ontologies. Example thesis: can a rule-based checker find contradictions in a university's course-prerequisite rules?"],
    ['Probabilistic', "Reasoning with uncertainty: Bayesian networks, hidden Markov models, probabilistic programs. Example thesis: does a Bayesian network give better-calibrated dengue risk estimates than logistic regression?"],
    ['Neuro-symbolic', "Combining neural networks with symbolic rules, so that models learn from data yet respect logic. Example thesis: do rule constraints reduce impossible answers from a question-answering model?"]]],
  ['Agents &\nlearning to act', "Agents that act in an environment and improve from feedback.", [
    ['Reinforcement learning', "Learning to act by trial, error and reward: Q-learning, PPO. Example thesis: can an RL traffic-light controller cut waiting time at a simulated intersection compared with fixed timings?"],
    ['Multi-agent systems', "Several agents that cooperate or compete: auctions, traffic, robot teams. Example thesis: do agents that share messages clear a simulated warehouse faster than independent ones?"],
    ['LLM agents', "Language models that plan, call tools and act over several steps. Example thesis: how often does a tool-using agent complete realistic university-office tasks, and where does it fail?"],
    ['Robotics', "AI in physical machines: perception, navigation, grasping, and moving from simulation to the real world. Example thesis: does domain randomisation help a policy trained in simulation work on a low-cost real robot arm?"]]],
  ['Generative AI', "Models that produce text, images, audio and code. Research makes them more capable, cheaper, better grounded and safer.", [
    ['LLMs', "Large language models trained on huge text collections; research covers fine-tuning (e.g. LoRA), prompting and small efficient models. Example thesis: does LoRA fine-tuning of a small open model beat prompting a large one on Bangla legal questions?"],
    ['RAG', "Retrieval-augmented generation: fetch relevant documents first, then answer from them, to reduce made-up answers. Example thesis: does hybrid keyword + dense retrieval reduce wrong answers in a university-handbook chatbot?"],
    ['Image generation', "Diffusion models and GANs that create or edit images, audio and video. Example thesis: do synthetic images from a diffusion model improve a classifier trained on a small medical dataset?"],
    ['Multimodal models', "Models that read images and text together (vision-language models). Example thesis: how accurately do open vision-language models describe Bangladeshi street scenes?"]]],
  ['Evaluation\n& safety', "Measuring what AI systems can really do, and making them safe, fair and accountable.", [
    ['Benchmarks & evals', "Fair tests of model ability; leaked test data and LLM-as-judge reliability are open problems. Example thesis: do LLM judges agree with human graders on Bangla short-answer questions?"],
    ['Hallucination', "Fluent but false output. Research measures, detects and reduces it. Example thesis: which prompting or retrieval method most reduces made-up references in generated literature summaries?"],
    ['Alignment & safety', "Making models follow intent and refuse harmful requests: RLHF, red-teaming, jailbreak defences. Example thesis: do Bangla prompts get past safety filters that block the same request in English?"],
    ['Bias & ethics', "Unequal treatment and social harm from AI systems. Example thesis: does an LLM CV screener rank identical CVs differently when only the applicant's name changes?"]]]],
  'Map of artificial intelligence research');

FIGS['map-nlp'] = () => treeMap('Natural language processing', "Computers that understand, generate and translate human language, in text and speech. Bangla has hundreds of millions of speakers but few resources, so local work is valuable.", [
  ['Text analysis', "Turning text into labels and structured information.", [
    ['Classification', "Give each text a label: topic, spam, fake or real news. Example thesis: does BanglaBERT beat TF-IDF with an SVM at fake-news detection, and in which news categories?"],
    ['Sentiment & emotion', "Detect opinions and feelings, including sarcasm. Example thesis: how well do models detect sentiment in product reviews that mix Bangla and English?"],
    ['Hate speech', "Detect abusive or harmful posts to support moderation. Example thesis: does a Bangla hate-speech model trained on Facebook comments still work on YouTube comments?"],
    ['Info extraction', "Find names of people, places and organisations (NER), and the relations and events between them. Example thesis: how accurate is Bangla NER on news, and which entity types does it miss most?"]]],
  ['Generation', "Producing fluent text that stays faithful to its source.", [
    ['Translation', "Translate between languages; judged with BLEU, chrF, COMET and human ratings. Example thesis: does fine-tuning NLLB on medical text improve Bangla–English translation of health leaflets?"],
    ['Summarisation', "Shorten documents while keeping the key facts; faithfulness is the main challenge. Example thesis: how often do summaries of Bangla news articles add facts that are not in the article?"],
    ['Paraphrase & simplify', "Rewrite text in other words, or for easier reading. Example thesis: do simplified health texts generated by a model help readers answer questions correctly?"],
    ['Grammar & spelling', "Detect and correct spelling and grammar errors. Example thesis: does a sequence-to-sequence model beat a rule-based checker on real Bangla spelling mistakes?"]]],
  ['Answers &\ndialogue', "Systems that answer questions or hold a conversation.", [
    ['Question answering', "Find or generate answers from passages or document collections. Example thesis: how well does a multilingual model answer Bangla questions about textbook passages?"],
    ['Chatbots', "Task-oriented and open conversation systems. Example thesis: does a RAG chatbot answer university admission questions more correctly than an FAQ search?"]]],
  ['Speech', "Spoken language: recognising, producing and identifying speech.", [
    ['Speech recognition', "Speech to text (ASR), measured by word error rate. Example thesis: how much does Whisper's word error rate on Bangla fall after fine-tuning on regional dialects?"],
    ['Text-to-speech', "Generate natural-sounding speech from text. Example thesis: do listeners rate a fine-tuned Bangla voice as natural as a recorded one in a mean-opinion-score test?"],
    ['Dialect & speaker ID', "Identify who is speaking or which dialect is spoken, e.g. Chittagonian or Sylheti. Example thesis: can a small model tell five Bangla dialects apart from 3-second clips?"]]],
  ['Low-resource &\nmultilingual', "Methods and data for languages with little labelled text, Bangla among them.", [
    ['Datasets', "Building corpora with clear annotation guidelines and an agreement check (Cohen's κ); a good dataset is a contribution in itself. Example thesis: a labelled Bangla cyberbullying corpus with an annotator-agreement study."],
    ['Cross-lingual transfer', "Train on a well-resourced language and apply to a low-resource one with multilingual models such as XLM-R. Example thesis: does extra training on Hindi help Bangla NER more than English alone?"],
    ['Code-mixing', "Text that mixes languages, or writes Bangla in Latin letters (Banglish). Example thesis: does converting Banglish to Bangla script before classification improve accuracy?"],
    ['LLMs for Bangla', "How well large models handle Bangla, and how to adapt them cheaply. Example thesis: does adding Bangla tokens to a model's vocabulary cut cost and improve accuracy?"]]]],
  'Map of NLP research');

FIGS['map-cv'] = () => treeMap('Computer vision', "Extracting meaning from images and video: from cleaning up a photo to recognising objects, reading text and rebuilding 3D scenes.", [
  ['Image\nprocessing', "Transforming images pixel by pixel, often as the first step before recognition.", [
    ['Enhancement', "Improve image quality: denoising, deblurring, low-light enhancement, super-resolution; measured with PSNR and SSIM. Example thesis: which low-light method most improves number-plate reading in night-time photos?"],
    ['Filters & features', "Classic operations: convolution, edge detection (Canny), morphology, keypoints such as SIFT and ORB. Example thesis: does contrast enhancement (CLAHE) before training improve leaf-disease classification?"],
    ['Compression', "Smaller image files with little visible loss: JPEG and learned compression. Example thesis: how much JPEG compression can a chest X-ray classifier tolerate before accuracy drops?"]]],
  ['Recognition', "Recognising what is in an image, and where.", [
    ['Classification', "One label per image: disease, species, defect. Example thesis: which lightweight CNN classifies mango diseases best on a mid-range phone?"],
    ['Object detection', "A box and a label for every object: YOLO, Faster R-CNN, DETR; measured by mAP. Example thesis: how reliably does YOLO detect rickshaws and CNG auto-rickshaws in Dhaka traffic video?"],
    ['Faces & people', "Face detection and recognition, body pose, re-identification, with serious privacy concerns. Example thesis: does face-verification accuracy differ across skin tones on a local dataset?"]]],
  ['Pixels &\ndocuments', "A label for every pixel, and reading text in images.", [
    ['Segmentation', "Give every pixel a class (U-Net, Segment Anything); measured with IoU and Dice. Example thesis: does U-Net map flooded areas in satellite images more accurately than thresholding?"],
    ['OCR & documents', "Read printed text, tables and page layouts. Example thesis: how accurate is OCR on old printed Bangla books, and which errors are most common?"],
    ['Handwriting', "Recognise handwritten characters and words; Bangla has hundreds of compound characters. Example thesis: which augmentation helps most in recognising handwritten Bangla compound characters?"]]],
  ['Video & 3D', "Understanding motion, depth and 3D shape.", [
    ['Tracking', "Follow objects from frame to frame (SORT, ByteTrack). Example thesis: how accurately can vehicles be counted at a busy intersection from one fixed camera?"],
    ['Action recognition', "Recognise what people do in video: falls, gestures, sign language. Example thesis: can a pose-based model recognise words of Bangla Sign Language?"],
    ['Depth & 3D', "Estimate depth from images and rebuild 3D scenes (stereo, NeRF, Gaussian splatting). Example thesis: is single-camera depth estimation accurate enough for a low-cost robot to avoid obstacles?"]]],
  ['Vision in\npractice', "Making vision models work in the real world.", [
    ['Remote sensing', "Satellite and drone images of land use, crops and floods. Example thesis: can Sentinel-2 images measure river-bank erosion along the Jamuna year by year?"],
    ['Edge deployment', "Running vision on phones and small boards with quantised, compact models. Example thesis: what speed–accuracy trade-off do small YOLO and MobileNet models give on a Raspberry Pi?"],
    ['Synthetic & fakes', "Generating training images (GANs, diffusion), and detecting fake images and deepfakes. Example thesis: does a deepfake detector trained on one generator catch images from another?"]]]],
  'Map of computer vision research');

FIGS['map-sec'] = () => treeMap('Cybersecurity', "How systems are attacked and how to defend them. Every study starts from a threat model: who the attacker is and what they can do. Test only systems you have permission to test.", [
  ['Network\nsecurity', "Protecting traffic, networks and the services on them.", [
    ['Intrusion detection', "Spot attacks in network traffic or logs with signatures or ML; datasets such as CIC-IDS2017 and UNSW-NB15. Example thesis: does an intrusion detector trained on one dataset still work on another?"],
    ['DDoS defence', "Detect and absorb floods of traffic. Example thesis: how quickly can an SDN-based detector spot and block a SYN flood in a Mininet network?"],
    ['IoT & wireless', "Weak devices, default passwords and insecure radio links. Example thesis: how many smart cameras on a campus network still use default passwords (with the network owner's permission)?"]]],
  ['Software &\nweb', "Bugs that attackers exploit, and finding them first.", [
    ['Web vulnerabilities', "SQL injection, cross-site scripting, broken access control (the OWASP Top 10). Example thesis: which of three open-source web scanners finds the most planted flaws in a deliberately vulnerable app?"],
    ['Fuzzing & analysis', "Find bugs automatically with random inputs (AFL++) or by analysing the code (static analysis, symbolic execution). Example thesis: which fuzzer finds more crashes in image-parsing libraries in 24 hours?"],
    ['Malware', "Detect and classify malicious programs from their code, their behaviour in a sandbox, or with ML. Example thesis: do CNNs on malware images classify Android malware families as well as API-call features?"],
    ['Mobile apps', "Permissions, data leaks and insecure storage in apps. Example thesis: how many popular finance apps send personal data to third parties?"]]],
  ['Cryptography', "The mathematics of secrecy, integrity and authentication, and its safe use.", [
    ['Protocols & login', "TLS, key exchange and passwordless login (passkeys, FIDO2), and checking them formally. Example thesis: can ProVerif find a flaw in a proposed OTP-based login protocol?"],
    ['Post-quantum', "Algorithms that resist quantum computers, such as ML-KEM (Kyber) and ML-DSA (Dilithium). Example thesis: how much does switching TLS to ML-KEM slow the handshake on low-end phones?"],
    ['Lightweight crypto', "Ciphers for tiny devices, such as ASCON, the NIST lightweight standard. Example thesis: how much energy does ASCON use compared with AES on an ESP32?"],
    ['Blockchain', "Distributed ledgers and smart contracts, and their bugs. Example thesis: how many contracts in a public dataset have re-entrancy bugs that Slither can detect?"]]],
  ['Privacy', "Protecting personal data in systems, apps and published statistics.", [
    ['Data privacy', "Anonymisation, k-anonymity, differential privacy. Example thesis: can 'anonymised' student records be re-identified from three attributes such as age, area and department?"],
    ['Tracking', "Web and app trackers, cookie banners, and whether privacy policies are followed. Example thesis: how many popular local websites load trackers before the user consents?"]]],
  ['Human\nfactors', "Security fails when people cannot use it, and attackers target people as well as code.", [
    ['Phishing & fraud', "Deceptive messages and scams, including mobile-money fraud. Example thesis: which features distinguish scam SMS messages, and can a classifier flag them on the phone?"],
    ['Usable security', "Security that people can and will use: passwords, two-factor login, warnings. Example thesis: why do some students refuse two-factor authentication, and what would change their minds?"],
    ['Awareness training', "Training and behaviour change. Example thesis: does a simulated phishing campaign with instant feedback lower click rates among staff?"]]],
  ['AI security', "Attacks on machine-learning models, and attacks that use them.", [
    ['Adversarial attacks', "Small input changes that fool a model, and defences against them. Example thesis: how robust is a malware classifier to changes that keep the program working?"],
    ['LLM security', "Prompt injection, jailbreaks, and data leaking from models. Example thesis: how often do RAG chatbots obey instructions hidden in the web pages they retrieve?"]]]],
  'Map of cybersecurity research');

FIGS['map-bio'] = () => treeMap('Biomedical informatics', "Computing for medicine, biology and public health. Work with patient data needs ethics approval, privacy protection and clinicians involved.", [
  ['Medical\nimaging', "Analysing X-ray, CT, MRI, ultrasound, retina and microscope images.", [
    ['Diagnosis', "Classify disease from images: pneumonia, tuberculosis, diabetic retinopathy. Example thesis: does a model trained on public chest X-rays keep its accuracy on X-rays from a local hospital?"],
    ['Segmentation', "Outline organs, tumours and lesions; measured with Dice. Example thesis: does a U-Net segment brain tumours as consistently as two radiologists agree with each other?"],
    ['Digital pathology', "Very large microscope-slide images, often labelled only per slide (multiple-instance learning). Example thesis: can a weakly supervised model grade cervical-cancer slides?"]]],
  ['Biosignals', "Signals from the body: ECG, EEG, muscle activity, and wearable sensors.", [
    ['ECG & heart', "Detect abnormal heart rhythms from ECG (datasets: MIT-BIH, PTB-XL). Example thesis: does a 1D CNN on single-lead ECG detect atrial fibrillation as well as on 12 leads?"],
    ['EEG & brain', "Seizure detection, sleep staging, brain–computer interfaces. Example thesis: can sleep stages be scored accurately from a single EEG channel?"],
    ['Wearables', "Phones and watches that track activity, heart rate and falls. Example thesis: how accurately does a low-cost smartwatch count steps for older adults?"]]],
  ['Clinical data', "Electronic health records, lab results and clinical notes.", [
    ['Risk prediction', "Who will develop a disease or get worse: diabetes, sepsis, readmission. Example thesis: which factors predict gestational diabetes in antenatal records, and is the model well calibrated?"],
    ['Clinical NLP', "Extract information from notes, prescriptions and patient messages. Example thesis: can medicines and doses be extracted reliably from typed prescriptions?"],
    ['Decision support', "Tools that help clinicians decide, and how clinicians actually use them. Example thesis: when do doctors accept or override a triage tool's suggestion?"]]],
  ['Bioinformatics', "Computing for genes, proteins and molecules.", [
    ['Sequences', "Align and compare DNA, RNA and protein sequences; find variants. Example thesis: which mutations distinguish dengue strains in public genome data from Bangladesh?"],
    ['Gene expression', "Which genes are active in which conditions (RNA-seq, single-cell data). Example thesis: which genes separate two cancer subtypes in a public TCGA dataset?"],
    ['Drug discovery', "Predict how molecules behave and bind to proteins (cheminformatics, GNNs, predicted structures). Example thesis: can a GNN screen approved drugs for activity against a dengue protein?"]]],
  ['Public &\ndigital health', "Health across whole populations, and through everyday technology.", [
    ['Epidemic models', "Model and forecast how diseases spread (SIR models, time series). Example thesis: do rainfall and temperature improve dengue case forecasts for Dhaka?"],
    ['mHealth', "Health apps, SMS reminders and telemedicine. Example thesis: do SMS reminders improve child-vaccination follow-up in a rural area?"],
    ['Health data systems', "Data standards (HL7 FHIR), national systems such as DHIS2, and data quality. Example thesis: how complete and consistent is district-level health reporting data?"]]]],
  'Map of biomedical informatics research');

FIGS['map-data'] = () => treeMap('Data science & IR', "Turning data into knowledge (patterns, forecasts, causes) and building systems that find the right information for a person: search engines and recommenders.", [
  ['Data mining', "Discovering patterns in large datasets.", [
    ['Clustering', "Group similar records: customers, students, regions. Example thesis: which learning-behaviour groups appear in LMS click logs, and do they predict grades?"],
    ['Association rules', "Items that occur together (Apriori, FP-Growth). Example thesis: which products are bought together in a supermarket's receipts, and do the rules change during Ramadan?"],
    ['Graph mining', "Patterns in networks: communities, influence, spread. Example thesis: how does misinformation spread through networks of Bangla Facebook pages?"],
    ['Process mining', "Rebuild real workflows from system event logs. Example thesis: where does a university's admission process get delayed, according to its logs?"]]],
  ['Analytics &\nprediction', "Forecasting, detecting and explaining with data.", [
    ['Forecasting', "Predict future values of a time series: ARIMA, Prophet, LightGBM, transformers. Splits must keep time order. Example thesis: which model forecasts weekly rice prices most accurately?"],
    ['Anomaly detection', "Find unusual records: fraud, faults, data errors, often with few labelled examples. Example thesis: can unsupervised methods flag fraudulent mobile-money transactions?"],
    ['Causal inference', "Estimate the effect of an action from observational data: matching, difference-in-differences. Example thesis: did a tuition-waiver policy change enrolment once other factors are controlled for?"],
    ['Learning analytics', "Data from students and courses used to predict and support learning. Example thesis: can activity in the first three weeks predict who will fail a programming course?"]]],
  ['Information\nretrieval', "Search engines: finding relevant documents for a query.", [
    ['Ranking', "Order documents by relevance: BM25, learning to rank, dense retrieval, re-rankers; measured with nDCG and MRR. Example thesis: does dense retrieval beat BM25 for Bangla news search?"],
    ['Query understanding', "Spelling correction, query expansion, and working out what the user means. Example thesis: does LLM query expansion improve recall for short Bangla queries?"],
    ['Search evaluation', "Test collections of queries with relevance judgments, and user studies of search. Example thesis: a test collection for Bangla legal search with graded relevance judgments."]]],
  ['Recommender\nsystems', "Suggesting items that people are likely to want.", [
    ['Collaborative filtering', "Learn from users with similar tastes: matrix factorisation, neural models. Example thesis: does matrix factorisation beat item-based nearest neighbours on a local e-commerce dataset?"],
    ['Content & hybrid', "Use item content (text, images), alone or mixed with collaborative filtering, to help new users and new items. Example thesis: do book descriptions improve recommendations for new users?"],
    ['Sequential', "Predict the next item from a session of clicks or orders (GRU4Rec, SASRec). Example thesis: does SASRec beat GRU4Rec on food-delivery order histories?"],
    ['Fairness & diversity', "Avoid popularity bias and filter bubbles, and give fair exposure to small sellers. Example thesis: how much exposure does a re-ranker give small sellers, and at what cost in accuracy?"]]],
  ['Data\nmanagement', "The systems and practices that make data usable and trustworthy.", [
    ['Data cleaning', "Detect and fix missing, duplicate and wrong values. Example thesis: which way of filling missing values least distorts results on a health-survey dataset?"],
    ['Big-data systems', "Processing at scale: Spark, stream processing, data lakes. Example thesis: how do Spark, Pandas and DuckDB compare on a 50 GB dataset on one machine?"],
    ['Visualisation', "Visual analytics and dashboards, and which charts people read correctly. Example thesis: do people judge trends more accurately from line charts or bar charts of the same data?"]]]],
  'Map of data science and information retrieval research');

FIGS['map-iot'] = () => treeMap('Networks & IoT', "How data moves between devices and computers efficiently, reliably and with little energy, and how billions of small devices sense and act.", [
  ['IoT systems', "Sensors and devices connected to the internet, and what they are used for.", [
    ['Sensor networks', "Many small battery-powered nodes that sense and relay data. Example thesis: which routing protocol gives the longest lifetime in a simulated river-monitoring network?"],
    ['Energy', "Duty cycling, low-power design and solar or other energy harvesting. Example thesis: how long can a solar-powered air-quality node keep running through cloudy monsoon weeks?"],
    ['Smart applications', "Agriculture, homes, health and cities. Example thesis: does a soil-moisture irrigation system save water compared with farmers' usual schedule in a field trial?"],
    ['Indoor positioning', "Locating devices indoors with Wi-Fi or Bluetooth fingerprints or UWB. Example thesis: how accurate is Bluetooth-beacon positioning in a multi-storey university building?"]]],
  ['Wireless &\nmobile', "Radio networks and mobile communication.", [
    ['Wi-Fi / 4G / 5G', "Capacity, coverage, handover and sharing radio resources. Example thesis: how does measured 4G throughput vary by operator and time of day across Dhaka?"],
    ['LoRa / BLE', "Low-power links: LoRa for long range, Bluetooth Low Energy for short. Example thesis: what range and delivery rate does LoRa achieve in a dense city compared with open fields?"],
    ['Vehicles & drones', "Networks of moving nodes: vehicle-to-vehicle links, drones as relays. Example thesis: where should drones hover to restore coverage after a cyclone, in simulation?"]]],
  ['Edge & cloud', "Deciding where computing happens: on the device, at the edge or in the cloud.", [
    ['Offloading', "Choose which tasks run on the device, edge or cloud to meet latency and energy limits. Example thesis: does a reinforcement-learning offloading policy beat greedy rules in iFogSim?"],
    ['TinyML', "Machine learning on microcontrollers with only kilobytes of memory. Example thesis: can Bangla voice-command recognition run on an ESP32 within 100 ms?"],
    ['Cloud systems', "Data centres, containers, serverless functions and autoscaling. Example thesis: how much do cold starts delay serverless functions written in different languages?"]]],
  ['Network\nsystems', "How networks are designed, programmed, measured and run.", [
    ['SDN', "Software-defined networking separates control from forwarding so software can manage the network (OpenFlow, P4). Example thesis: does SDN load balancing cut latency in a simulated campus network?"],
    ['Congestion control', "How senders share capacity: TCP CUBIC and BBR, QUIC, queue management. Example thesis: does BBR outperform CUBIC on lossy mobile links?"],
    ['Measurement', "Measuring real networks: latency, loss, throughput, outages. Example thesis: how do DNS lookup times differ across local internet providers?"],
    ['ML for networks', "Machine learning for traffic classification, prediction and management. Example thesis: can encrypted traffic be classified by application from packet sizes and timing alone?"]]]],
  'Map of networking and IoT research');

FIGS['map-arch'] = () => treeMap('Architecture & hardware', "How processors, memory and accelerators are organised to run programs fast with little energy, and how the digital circuits inside them are designed and verified.", [
  ['Processors', "How a processor core runs instructions.", [
    ['Pipelines', "Overlap instructions, and run them out of order, while handling hazards and stalls. Example thesis: how much do forwarding paths raise instructions per cycle in a 5-stage RISC-V pipeline?"],
    ['Branch prediction', "Guess where the program goes next to keep the pipeline full: bimodal, gshare, TAGE. Example thesis: how much does a TAGE-style predictor improve on a 2-bit counter on embedded benchmarks?"],
    ['RISC-V & ISA', "Instruction-set design and custom instructions on open cores. Example thesis: does a custom instruction speed up Bangla text processing enough to justify its extra area?"],
    ['Multicore', "Many cores sharing memory: cache coherence, synchronisation, scheduling. Example thesis: how much does false sharing slow a parallel histogram, and how much does padding help?"]]],
  ['Memory', "Feeding the processor with data fast enough.", [
    ['Caches', "Small, fast copies of data: size, associativity, replacement policy. Example thesis: how does L1 data-cache size affect the miss rate of three different workloads in gem5?"],
    ['Prefetching', "Fetch data before it is needed. Example thesis: does a simple stride prefetcher reduce memory stalls for image-processing kernels in ChampSim?"],
    ['DRAM & storage', "Main memory, non-volatile memory, SSDs and processing-in-memory. Example thesis: how much energy would processing-in-memory save on a database scan, in simulation?"]]],
  ['Accelerators', "Hardware built for one job, far faster per watt than a general processor.", [
    ['ML accelerators', "Systolic arrays and dataflows for neural networks. Example thesis: can a small CNN accelerator on a low-cost FPGA beat a Raspberry Pi in images per joule?"],
    ['GPU computing', "Massively parallel processors and how to program them (CUDA). Example thesis: how much faster is a CUDA image filter than the CPU version, and what limits it?"],
    ['FPGA & HLS', "Reconfigurable chips, and high-level synthesis that turns C/C++ into hardware. Example thesis: how close does HLS come to hand-written Verilog in area and speed for an FFT?"]]],
  ['Digital logic', "Designing circuits that are correct, small, fast and frugal.", [
    ['Arithmetic units', "Adders, multipliers, dividers and floating-point units. Example thesis: which adder design gives the best delay × area on a given FPGA?"],
    ['Approximate circuits', "Trade exact results for less area or energy where small errors are acceptable. Example thesis: can an approximate 8-bit multiplier cut FPGA area by 30% while keeping image quality above 40 dB PSNR?"],
    ['Low-power design', "Clock gating, power gating and voltage scaling. Example thesis: how much energy does clock gating save in a sensor-node processor?"]]],
  ['Verification\n& security', "Making sure hardware does what it should, and nothing an attacker can abuse.", [
    ['Testbenches', "Check a design with directed and constrained-random tests, and measure coverage. Example thesis: does constrained-random testing find more bugs than directed tests in a RISC-V ALU?"],
    ['Formal verification', "Prove that a design always meets its properties (assertions, model checking). Example thesis: can SymbiYosys prove that a FIFO design never overflows or underflows?"],
    ['Hardware security', "Side channels, hardware Trojans and fault attacks. Example thesis: can cache-timing leakage be measured on a classroom FPGA design, and does partitioning remove it?"]]]],
  'Map of computer architecture and hardware research');

FIGS['map-se'] = () => treeMap('Software engineering', "How software is built, tested, maintained and used by teams, studied both by building tools and by gathering evidence from real projects and developers.", [
  ['Testing &\nquality', "Finding bugs before users do.", [
    ['Test generation', "Generate tests automatically: search-based (EvoSuite), random, or with LLMs. Example thesis: do LLM-generated unit tests reach the coverage of EvoSuite on open-source Java projects?"],
    ['Mutation testing', "Judge a test suite by how many deliberately injected bugs it catches. Example thesis: does high code coverage mean a high mutation score in student projects?"],
    ['Defect prediction', "Predict which files will have bugs from code metrics and history. Example thesis: does a model trained on one project predict defects in another?"],
    ['Flaky tests', "Tests that pass or fail without any code change. Example thesis: what are the most common causes of flaky tests in popular Python projects?"]]],
  ['Maintenance', "Keeping code healthy as it changes.", [
    ['Smells & tech debt', "Signs of poor design, and shortcuts that cost effort later. Example thesis: do classes with code smells change more often and have more bugs?"],
    ['Refactoring', "Improving the structure of code without changing its behaviour. Example thesis: how often do refactorings suggested by an LLM break existing tests?"],
    ['Dependencies', "Libraries, versions and vulnerable packages. Example thesis: how long do npm projects take to update a dependency with a known vulnerability?"]]],
  ['AI for code', "Models that understand, write and fix code.", [
    ['Code generation', "From a description to code, checked by running tests (HumanEval, SWE-bench). Example thesis: how often is LLM-generated Python code correct but insecure?"],
    ['Program repair', "Fix bugs automatically. Example thesis: does showing an LLM the failing test's output improve repair success on Defects4J?"],
    ['Review & summaries', "Generate review comments, commit messages and code summaries. Example thesis: do developers find LLM review comments on real pull requests useful?"],
    ['AI assistants in use', "How developers and students actually use coding assistants. Example thesis: do students who use an AI assistant learn less programming than those who do not?"]]],
  ['Empirical\nstudies', "Evidence about how software and teams really work.", [
    ['Repository mining', "Evidence at scale from version history, issues and pull requests. Example thesis: how long do first-time contributors wait for a pull-request review?"],
    ['Developer studies', "Surveys, interviews and observation of developers. Example thesis: what challenges do local software companies face when adopting agile methods?"],
    ['Process & DevOps', "Agile, continuous integration and delivery, and their effects. Example thesis: does adopting CI shorten bug-fix time in open-source projects?"]]],
  ['Requirements\n& design', "Deciding what to build and how to structure it.", [
    ['Requirements', "Gathering, writing and prioritising requirements, and finding ambiguity. Example thesis: can an LLM find ambiguous statements in requirement documents as well as analysts do?"],
    ['Architecture', "Monoliths and microservices, design decisions, and architecture that decays over time. Example thesis: what do teams gain and lose when they move to microservices?"]]]],
  'Map of software engineering research');

FIGS['map-hci'] = () => treeMap('Human–computer interaction', "How people use technology, and designing technology that fits people. Claims are always tested with real users.", [
  ['Usability\n& UX', "Making interfaces effective, efficient and satisfying to use.", [
    ['Usability testing', "Real users do realistic tasks while you measure success, time, errors and satisfaction (SUS). Example thesis: which of two checkout designs lets first-time users pay faster with fewer errors?"],
    ['Interface design', "Layout, navigation, feedback and visual design. Example thesis: does a bottom navigation bar help older users find features faster than a hidden menu?"],
    ['Dark patterns', "Designs that push users into choices they did not intend. Example thesis: how common are dark patterns in popular e-commerce apps, and which kinds?"]]],
  ['Accessibility', "Technology everyone can use, including people with disabilities.", [
    ['Visual impairment', "Screen readers, alternative text, audio interfaces. Example thesis: how usable are government websites with a screen reader, judged by a WCAG 2.2 audit and user tests?"],
    ['Hearing & motor', "Captions, sign language, large targets, switch access. Example thesis: do automatic Bangla captions help Deaf students follow recorded lectures?"],
    ['Literacy & age', "Voice, icons and simple flows for people who read little or are new to smartphones. Example thesis: does a voice-first app help low-literacy farmers check market prices?"]]],
  ['Interaction\ntechniques', "New ways to interact beyond keyboard, mouse and touch.", [
    ['Voice & gesture', "Input by speaking or moving. Example thesis: how accurate and tiring is mid-air gesture input compared with touch for a public kiosk?"],
    ['AR & VR', "Augmented and virtual reality interfaces. Example thesis: does a VR lab simulation teach a chemistry procedure as well as a real lab session?"],
    ['Text entry', "Keyboards and input methods, for example for Bangla script. Example thesis: which Bangla phone keyboard layout lets new users type fastest after a week of practice?"]]],
  ['Human–AI\ninteraction', "How people work with, trust and are affected by AI systems.", [
    ['Trust & reliance', "When people trust AI advice too much or too little. Example thesis: do explanations make students accept wrong chatbot answers less often?"],
    ['Designing AI tools', "Interfaces for chatbots, assistants and recommenders. Example thesis: does showing sources with a chatbot's answer change how often users check it?"]]],
  ['Social &\nICTD', "Technology in communities and society, including development settings (ICTD).", [
    ['ICTD', "Information and communication technology for development: designing for low-resource settings. Example thesis: how do rural women use mobile money, and what stops them from using it more?"],
    ['Health & well-being', "Apps for mental health, fitness and behaviour change. Example thesis: does a reminder app make students' sleep more regular over four weeks?"],
    ['Education', "Tools for teaching and learning. Example thesis: do interactive slides improve quiz scores compared with static PDF notes?"],
    ['Social computing', "Online communities, social media and misinformation. Example thesis: how do social-media users decide whether to share a news post?"]]]],
  'Map of HCI research');
