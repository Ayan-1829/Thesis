"""Worked thesis: replicating "99% accuracy" for early-stage diabetes prediction on the Sylhet dataset.

Base paper: V. Vakil, S. Pachchigar, C. Chavda, S. Soni, "Explainable predictions of different machine
learning algorithms used to predict Early Stage diabetes", arXiv:2111.09939, 2021 (CC BY 4.0).
Data: UCI "Early stage diabetes risk prediction dataset" (id 529), file diabetes_data_upload.csv.

usage:  python experiment.py diabetes_data_upload.csv results.json
needs:  Python 3.9+, scikit-learn, pandas, numpy, scipy, xgboost
Every number in the worked thesis and the paper comes from results.json written by this script.
"""
import json, os, sys, time, warnings
os.environ['PYTHONWARNINGS'] = 'ignore'          # also in the parallel workers (see the numpy/Accelerate note in the thesis)
import numpy as np, pandas as pd
from scipy import stats
from sklearn.base import clone
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, balanced_accuracy_score, f1_score, recall_score, roc_auc_score,
                             precision_recall_fscore_support)
from sklearn.model_selection import GridSearchCV, RepeatedStratifiedKFold, StratifiedKFold, StratifiedGroupKFold
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import MinMaxScaler, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from xgboost import XGBClassifier

warnings.filterwarnings('ignore')
CSV, OUT = sys.argv[1], sys.argv[2]
R = {}
t0 = time.time()

# ---------------------------------------------------------------- 1. load and encode
df = pd.read_csv(CSV)
y_all = (df['class'] == 'Positive').astype(int).values
X_df = df.drop(columns='class').copy()
X_df['Gender'] = (X_df['Gender'] == 'Male').astype(int)
for c in X_df.columns:
    if X_df[c].dtype == object:
        X_df[c] = (X_df[c] == 'Yes').astype(int)
X_all = X_df.values.astype(float)
FEATS = list(X_df.columns)
profile = X_df.astype(str).agg('|'.join, axis=1).values          # one id per identical predictor vector
_, groups_all = np.unique(profile, return_inverse=True)

# ---------------------------------------------------------------- 2. data audit
sizes = pd.Series(profile).value_counts()
keep = ~pd.Series(profile).duplicated().values                   # first copy of every profile
R['audit'] = {
    'rows': int(len(df)), 'features': int(X_all.shape[1]),
    'positive': int(y_all.sum()), 'negative': int((1 - y_all).sum()),
    'male': int(X_df['Gender'].sum()), 'female': int(len(df) - X_df['Gender'].sum()),
    'age_min': int(df.Age.min()), 'age_max': int(df.Age.max()), 'age_mean': round(float(df.Age.mean()), 1),
    'missing': int(df.isna().sum().sum()),
    'duplicate_rows': int((~keep).sum()), 'unique_rows': int(keep.sum()),
    'profiles_with_copies': int((sizes > 1).sum()), 'largest_copy_group': int(sizes.max()),
    'conflicting_labels': int((df.groupby(profile)['class'].nunique() > 1).sum()),
    'unique_positive': int(y_all[keep].sum()), 'unique_negative': int((1 - y_all[keep]).sum()),
}
Xu, yu = X_all[keep], y_all[keep]

# ---------------------------------------------------------------- 3. reproduce the paper's protocol
# "After random shuffling of the data, we use the first 312 examples for training" -> 312 train / 208 test.
def paper_models(seed):
    return {
        'Random Forest': RandomForestClassifier(random_state=seed),
        'Decision Tree': DecisionTreeClassifier(random_state=seed),
        'SVM': SVC(random_state=seed),                                         # no scaling, as in the paper
        'XGBoost': XGBClassifier(learning_rate=0.01, random_state=seed, verbosity=0),  # Fig. 11: lr = 0.01
    }

def ann(seed):                                                                 # 16 -> 128 -> 64 -> 1, 250 epochs
    return MLPClassifier(hidden_layer_sizes=(128, 64), max_iter=250, random_state=seed)

def paper_split(seed):
    idx = np.random.RandomState(seed).permutation(len(y_all))
    return idx[:312], idx[312:]

def per_class(y, p):
    pr, rc, f1, _ = precision_recall_fscore_support(y, p, labels=[0, 1], zero_division=0)
    return {'neg': [round(pr[0], 2), round(rc[0], 2), round(f1[0], 2)], 'pos': [round(pr[1], 2), round(rc[1], 2), round(f1[1], 2)]}

def run_paper(seed, detail=False):
    tr, te = paper_split(seed)
    out = {}
    for name, m in paper_models(seed).items():
        p = clone(m).fit(X_all[tr], y_all[tr]).predict(X_all[te])
        out[name] = (accuracy_score(y_all[te], p), per_class(y_all[te], p) if detail else None)
    errs = []                                                                   # KNN: k picked from the test-error curve
    for k in range(1, 40):
        p = KNeighborsClassifier(n_neighbors=k).fit(X_all[tr], y_all[tr]).predict(X_all[te])
        errs.append(1 - accuracy_score(y_all[te], p))
    kbest = int(np.argmin(errs)) + 1
    p = KNeighborsClassifier(n_neighbors=kbest).fit(X_all[tr], y_all[tr]).predict(X_all[te])
    out['KNN'] = (accuracy_score(y_all[te], p), per_class(y_all[te], p) if detail else None)
    accs = []                                                                   # ANN: "maximum accuracy captured after three trials"
    for t in range(3):
        accs.append(accuracy_score(y_all[te], ann(seed * 10 + t).fit(X_all[tr], y_all[tr]).predict(X_all[te])))
    out['ANN'] = (max(accs), None)
    return out, kbest, errs, accs

ORDER = ['Random Forest', 'Decision Tree', 'ANN', 'KNN', 'SVM', 'XGBoost']
first, kbest0, errs0, ann0 = run_paper(0, detail=True)
R['reproduce_seed0'] = {m: {'acc': round(first[m][0], 3), 'per_class': first[m][1]} for m in ORDER}
R['reproduce_seed0']['KNN']['k'] = kbest0
R['reproduce_seed0']['ANN']['three_trials'] = [round(a, 3) for a in ann0]
R['knn_error_curve_seed0'] = [round(e, 4) for e in errs0]
R['paper_reported'] = {'Random Forest': 0.99, 'Decision Tree': 0.96, 'ANN': 0.98, 'KNN': 0.92, 'SVM': 0.62, 'XGBoost': 0.97}

SPLITS = 100
many = {m: [] for m in ORDER}; ks = []; ann_mean = []; seen_frac = []; rf_seen = []; rf_unseen = []
for s in range(SPLITS):
    res, kb, _, accs = run_paper(s)
    for m in ORDER:
        many[m].append(res[m][0])
    ks.append(kb); ann_mean.append(float(np.mean(accs)))
    tr, te = paper_split(s)                                                     # how many test rows were seen in training?
    trset = set(profile[tr]); seen = np.array([profile[i] in trset for i in te])
    seen_frac.append(seen.mean())
    p = RandomForestClassifier(random_state=s).fit(X_all[tr], y_all[tr]).predict(X_all[te])
    rf_seen.append(accuracy_score(y_all[te][seen], p[seen])); rf_unseen.append(accuracy_score(y_all[te][~seen], p[~seen]))

def summ(v):
    v = np.asarray(v, float)
    return {'mean': round(v.mean(), 3), 'sd': round(v.std(ddof=1), 3), 'min': round(v.min(), 3), 'max': round(v.max(), 3),
            'p05': round(np.percentile(v, 5), 3), 'p95': round(np.percentile(v, 95), 3)}

R['paper_protocol_100_splits'] = {m: summ(many[m]) for m in ORDER}
R['paper_protocol_100_splits']['RF_ge_0.99_share'] = round(float(np.mean(np.array(many['Random Forest']) >= 0.985)), 2)
R['knn_k_chosen_on_test'] = {'k1_share': round(float(np.mean(np.array(ks) == 1)), 2), 'values': {int(k): int(c) for k, c in zip(*np.unique(ks, return_counts=True))}}
R['ann_best_vs_mean'] = {'best_of_3': summ(many['ANN']), 'mean_of_3': summ(ann_mean)}
R['leak'] = {'test_rows_seen_in_train': summ(seen_frac), 'rf_acc_seen': summ(rf_seen), 'rf_acc_unseen': summ(rf_unseen)}

# SVM: is 0.62 the majority class? does scaling fix it?
svm_raw, svm_scaled, svm_majority = [], [], []
for s in range(SPLITS):
    tr, te = paper_split(s)
    p = SVC().fit(X_all[tr], y_all[tr]).predict(X_all[te])
    svm_raw.append(accuracy_score(y_all[te], p)); svm_majority.append(float(np.mean(p == 1)))
    p = make_pipeline(MinMaxScaler(), SVC()).fit(X_all[tr], y_all[tr]).predict(X_all[te])
    svm_scaled.append(accuracy_score(y_all[te], p))
R['svm'] = {'unscaled': summ(svm_raw), 'share_predicted_positive_unscaled': summ(svm_majority), 'minmax_scaled': summ(svm_scaled),
            'test_positive_share': summ([y_all[paper_split(s)[1]].mean() for s in range(SPLITS)])}

# ---------------------------------------------------------------- 4. leakage-aware evaluation on the 251 unique rows
class Rule:                                                                     # two-symptom rule: Polyuria OR Polydipsia
    def __init__(self): pass
    def get_params(self, deep=True): return {}
    def set_params(self, **k): return self
    def fit(self, X, y): return self
    def predict(self, X): return ((X[:, FEATS.index('Polyuria')] + X[:, FEATS.index('Polydipsia')]) > 0).astype(int)
    def predict_proba(self, X):
        s = (X[:, FEATS.index('Polyuria')] + X[:, FEATS.index('Polydipsia')]) / 2
        return np.c_[1 - s, s]

inner = StratifiedKFold(5, shuffle=True, random_state=1)
def tuned(est, grid): return GridSearchCV(est, grid, cv=inner, scoring='balanced_accuracy', n_jobs=-1)

def model_zoo(seed):
    return {
        'Majority class': DummyClassifier(strategy='most_frequent'),
        'Rule: Polyuria or Polydipsia': Rule(),
        'Logistic regression': tuned(make_pipeline(MinMaxScaler(), LogisticRegression(max_iter=2000)), {'logisticregression__C': [0.1, 1, 10]}),
        'Decision tree': tuned(DecisionTreeClassifier(random_state=seed), {'max_depth': [3, 5, None]}),
        'Random forest': RandomForestClassifier(n_estimators=300, random_state=seed),
        'KNN': tuned(make_pipeline(MinMaxScaler(), KNeighborsClassifier()), {'kneighborsclassifier__n_neighbors': [1, 3, 5, 7, 9, 15]}),
        'SVM (RBF)': tuned(make_pipeline(MinMaxScaler(), SVC(probability=True, random_state=seed)), {'svc__C': [0.1, 1, 10], 'svc__gamma': ['scale', 0.1]}),
        'Neural network': tuned(make_pipeline(MinMaxScaler(), MLPClassifier(hidden_layer_sizes=(128, 64), max_iter=2000, random_state=seed)),
                                {'mlpclassifier__alpha': [1e-4, 1e-3, 1e-2]}),
        'XGBoost': XGBClassifier(n_estimators=300, learning_rate=0.05, max_depth=3, random_state=seed, verbosity=0),
    }

def metrics(y, p, prob):
    return {'acc': accuracy_score(y, p), 'bacc': balanced_accuracy_score(y, p), 'sens': recall_score(y, p, pos_label=1),
            'spec': recall_score(y, p, pos_label=0), 'f1': f1_score(y, p), 'auc': roc_auc_score(y, prob) if len(set(y)) > 1 else np.nan}

def evaluate(X, y, splits, label):
    scores = {}; n_tr = n_te = None
    for f, (tr, te) in enumerate(splits):
        n_tr, n_te = len(tr), len(te)
        for name, m in model_zoo(f).items():
            mm = clone(m) if not isinstance(m, Rule) else m
            mm.fit(X[tr], y[tr])
            prob = mm.predict_proba(X[te])[:, 1]
            scores.setdefault(name, []).append(metrics(y[te], mm.predict(X[te]), prob))
    return scores, n_tr, n_te

def ci_corrected(v, n_tr, n_te):                                                # Nadeau & Bengio corrected resampled t interval
    v = np.asarray(v, float); J = len(v); var = v.var(ddof=1)
    se = np.sqrt((1 / J + n_te / n_tr) * var)
    t = stats.t.ppf(0.975, J - 1)
    return [round(max(0.0, v.mean() - t * se), 3), round(min(1.0, v.mean() + t * se), 3)]

def table(scores, n_tr, n_te):
    out = {}
    for name, rows in scores.items():
        d = {}
        for k in ['acc', 'bacc', 'sens', 'spec', 'f1', 'auc']:
            v = [r[k] for r in rows]
            d[k] = {'mean': round(float(np.mean(v)), 3), 'sd': round(float(np.std(v, ddof=1)), 3), 'ci': ci_corrected(v, n_tr, n_te)}
        out[name] = d
    return out

def corrected_test(a, b, n_tr, n_te):
    d = np.asarray(a, float) - np.asarray(b, float); J = len(d)
    se = np.sqrt((1 / J + n_te / n_tr) * d.var(ddof=1))
    t = d.mean() / se if se > 0 else np.inf
    p = 2 * stats.t.sf(abs(t), J - 1)
    return {'diff': round(float(d.mean()), 3), 't': round(float(t), 2), 'p': float(f'{p:.3g}')}

cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=10, random_state=42)
dedup_scores, ntr, nte = evaluate(Xu, yu, list(cv.split(Xu, yu)), 'dedup')
R['dedup_cv'] = {'design': '251 unique rows, stratified 5-fold CV repeated 10 times (50 folds), tuning by inner 5-fold CV on the training folds only',
                 'n_train': ntr, 'n_test': nte, 'results': table(dedup_scores, ntr, nte)}
B = lambda a, b, k='bacc': corrected_test([r[k] for r in dedup_scores[a]], [r[k] for r in dedup_scores[b]], ntr, nte)
R['dedup_tests'] = {'RF vs LR (bacc)': B('Random forest', 'Logistic regression'), 'RF vs Rule (bacc)': B('Random forest', 'Rule: Polyuria or Polydipsia'),
                    'RF vs XGB (bacc)': B('Random forest', 'XGBoost'), 'LR vs Rule (bacc)': B('Logistic regression', 'Rule: Polyuria or Polydipsia'),
                    'RF vs LR (acc)': B('Random forest', 'Logistic regression', 'acc')}

# the first attempt used early stopping: with ~201 training rows, 10% held out for stopping is ~20 rows
es = []
for f, (tr, te) in enumerate(list(cv.split(Xu, yu))):
    m = make_pipeline(MinMaxScaler(), MLPClassifier(hidden_layer_sizes=(128, 64), max_iter=500, early_stopping=True, random_state=f)).fit(Xu[tr], yu[tr])
    p = m.predict(Xu[te]); es.append((balanced_accuracy_score(yu[te], p), recall_score(yu[te], p, pos_label=0), m[-1].n_iter_))
R['nn_early_stopping'] = {'bacc': round(float(np.mean([e[0] for e in es])), 3), 'spec': round(float(np.mean([e[1] for e in es])), 3),
                          'iterations_median': int(np.median([e[2] for e in es]))}

# the second attempt tuned the L2 penalty over [1e-4, 1e-2, 1.0]; 1.0 turned out to collapse the network. Each value on its own:
chk = {}
for alpha in [1e-4, 1e-2, 1.0]:
    b, sp = [], []
    for f, (tr, te) in enumerate(list(cv.split(Xu, yu))):
        m = make_pipeline(MinMaxScaler(), MLPClassifier(hidden_layer_sizes=(128, 64), max_iter=2000, alpha=alpha, random_state=f)).fit(Xu[tr], yu[tr])
        p = m.predict(Xu[te]); b.append(balanced_accuracy_score(yu[te], p)); sp.append(recall_score(yu[te], p, pos_label=0))
    chk[str(alpha)] = {'bacc': round(float(np.mean(b)), 3), 'sd': round(float(np.std(b, ddof=1)), 3), 'spec': round(float(np.mean(sp)), 3), 'folds_below_0.6': int((np.array(b) < 0.6).sum())}
R['nn_alpha_check'] = chk

# row-level CV on all 520 rows (what most papers do) vs profile-grouped CV on all 520 rows
row_scores, ntr2, nte2 = evaluate(X_all, y_all, list(RepeatedStratifiedKFold(n_splits=5, n_repeats=10, random_state=42).split(X_all, y_all)), 'row')
grp_splits = []
for r in range(10):
    grp_splits += list(StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=100 + r).split(X_all, y_all, groups_all))
grp_scores, ntr3, nte3 = evaluate(X_all, y_all, grp_splits, 'grouped')
R['row_cv'] = {'design': '520 rows, stratified 5-fold CV x 10, duplicates may fall in train and test', 'results': table(row_scores, ntr2, nte2)}
R['grouped_cv'] = {'design': '520 rows, StratifiedGroupKFold by identical profile x 10', 'results': table(grp_scores, ntr3, nte3)}

# ---------------------------------------------------------------- 5. which features matter? (permutation importance on held-out folds)
imp = {f: [] for f in FEATS}
for f, (tr, te) in enumerate(StratifiedKFold(5, shuffle=True, random_state=7).split(Xu, yu)):
    m = RandomForestClassifier(n_estimators=300, random_state=f).fit(Xu[tr], yu[tr])
    pi = permutation_importance(m, Xu[te], yu[te], scoring='balanced_accuracy', n_repeats=30, random_state=f)
    for i, name in enumerate(FEATS):
        imp[name].append(pi.importances_mean[i])
R['importance_rf'] = sorted([[k, round(float(np.mean(v)), 3), round(float(np.std(v, ddof=1)), 3)] for k, v in imp.items()], key=lambda r: -r[1])
lr = make_pipeline(MinMaxScaler(), LogisticRegression(max_iter=2000)).fit(Xu, yu)
R['lr_coef'] = sorted([[f, round(float(c), 2)] for f, c in zip(FEATS, lr[-1].coef_[0])], key=lambda r: -abs(r[1]))

R['raw'] = {'paper_splits': {m: [round(float(x), 4) for x in many[m]] for m in ORDER},
            'rf_seen': [round(float(x), 4) for x in rf_seen], 'rf_unseen': [round(float(x), 4) for x in rf_unseen],
            'seen_frac': [round(float(x), 4) for x in seen_frac],
            'bacc': {proto: {m: [round(float(r['bacc']), 4) for r in rows] for m, rows in sc.items()}
                     for proto, sc in (('row', row_scores), ('grouped', grp_scores), ('dedup', dedup_scores))},
            'acc': {proto: {m: [round(float(r['acc']), 4) for r in rows] for m, rows in sc.items()}
                    for proto, sc in (('row', row_scores), ('grouped', grp_scores), ('dedup', dedup_scores))}}
R['runtime_s'] = round(time.time() - t0, 1)
import sklearn, xgboost, scipy
R['versions'] = {'python': sys.version.split()[0], 'sklearn': sklearn.__version__, 'xgboost': xgboost.__version__, 'numpy': np.__version__,
                 'pandas': pd.__version__, 'scipy': scipy.__version__}
json.dump(R, open(OUT, 'w'), indent=1)
print('done in', R['runtime_s'], 's')
