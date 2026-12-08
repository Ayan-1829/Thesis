"""Figures for the worked thesis and its paper, drawn from results.json (written by experiment.py).
usage: python figures.py results.json outdir
"""
import json, os, sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

R = json.load(open(sys.argv[1])); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
plt.rcParams.update({'font.family': 'serif', 'font.size': 9, 'axes.spines.top': False, 'axes.spines.right': False,
                     'axes.linewidth': 0.6, 'xtick.major.width': 0.6, 'ytick.major.width': 0.6, 'svg.fonttype': 'none',
                     'pdf.fonttype': 42, 'figure.dpi': 150})
INK, GREY, ACC = '#222222', '#9a9a9a', '#b3261e'

def save(fig, name):
    fig.tight_layout()
    for ext in ('svg', 'pdf', 'png'):
        fig.savefig(os.path.join(OUT, f'{name}.{ext}'), bbox_inches='tight', dpi=220 if ext == 'png' else None)
    plt.close(fig)

# Fig. 1: one split is a lottery -- accuracy of each model over 100 random 312/208 splits, with the paper's value
order = ['Random Forest', 'XGBoost', 'ANN', 'Decision Tree', 'KNN', 'SVM']
raw = R['raw']['paper_splits']; rep = R['paper_reported']
fig, ax = plt.subplots(figsize=(4.2, 2.9))
ax.boxplot([raw[m] for m in order], vert=False, widths=0.55, showfliers=True, flierprops={'markersize': 2.5, 'markeredgecolor': GREY},
           medianprops={'color': INK}, boxprops={'color': INK}, whiskerprops={'color': INK}, capprops={'color': INK})
ax.scatter([rep[m] for m in order], range(1, len(order) + 1), marker='D', s=16, color=ACC, zorder=3, label='reported in the base paper')
ax.set_yticks(range(1, len(order) + 1)); ax.set_yticklabels(order); ax.invert_yaxis()
ax.set_xlabel('test accuracy over 100 random 312/208 splits')
ax.legend(frameon=False, loc='lower left', bbox_to_anchor=(0, 1.0), fontsize=8, handletextpad=0.3)
save(fig, 'fig1-splits')

# Fig. 2: test rows that have an identical copy in the training rows vs rows that do not (Random Forest)
fig, ax = plt.subplots(figsize=(4.2, 2.1))
seen, unseen = R['raw']['rf_seen'], R['raw']['rf_unseen']
ax.boxplot([unseen, seen], vert=False, widths=0.5, medianprops={'color': INK}, flierprops={'markersize': 2.5, 'markeredgecolor': GREY})
ax.set_yticks([1, 2]); ax.set_yticklabels(['no copy in\ntraining rows', 'identical copy\nin training rows'])
ax.set_xlabel('Random Forest accuracy on these test rows')
ax.annotate('always 1.000', (1.0, 2), xytext=(-6, 0), textcoords='offset points', ha='right', va='center', fontsize=8)
sf = R['leak']['test_rows_seen_in_train']['mean']
ax.set_title(f'{round(sf * 100)}% of test rows have a copy in training (mean, 100 splits)', fontsize=8, loc='left')
save(fig, 'fig2-seen')

# Fig. 3: the same models under three evaluation protocols (balanced accuracy, mean and corrected 95% interval)
models = ['Random forest', 'XGBoost', 'Logistic regression', 'Rule: Polyuria or Polydipsia', 'Majority class']
labels = ['Random forest', 'XGBoost', 'Logistic regression', 'Rule (Polyuria or Polydipsia)', 'Majority class']
protos = [('row_cv', 'row-level CV, 520 rows', 'o', INK), ('grouped_cv', 'grouped by profile, 520 rows', 's', GREY), ('dedup_cv', 'deduplicated, 251 rows', 'D', ACC)]
fig, ax = plt.subplots(figsize=(4.2, 3.1))
for j, (key, lab, mk, col) in enumerate(protos):
    for i, m in enumerate(models):
        d = R[key]['results'][m]['bacc']; y = i + (j - 1) * 0.22
        ax.errorbar(d['mean'], y, xerr=[[d['mean'] - d['ci'][0]], [d['ci'][1] - d['mean']]], fmt=mk, color=col, ms=3.5, lw=0.8, capsize=1.5,
                    label=lab if i == 0 else None)
ax.set_yticks(range(len(models))); ax.set_yticklabels(labels); ax.invert_yaxis()
ax.set_xlabel('balanced accuracy, mean and 95% CI', loc='right')
ax.set_xlim(0.45, 1.01)
ax.legend(frameon=False, fontsize=7.5, loc='lower left', bbox_to_anchor=(-0.02, 1.0), ncol=1, handletextpad=0.3)
save(fig, 'fig3-protocols')

# Fig. 4: permutation importance (Random Forest, held-out folds of the 251 unique rows)
imp = R['importance_rf'][:8][::-1]
fig, ax = plt.subplots(figsize=(4.2, 2.4))
ax.barh([r[0] for r in imp], [r[1] for r in imp], xerr=[r[2] for r in imp], color=GREY, ecolor=INK, error_kw={'lw': 0.7, 'capsize': 1.5})
ax.set_xlabel('drop in balanced accuracy when shuffled')
save(fig, 'fig4-importance')
print('figures written to', OUT)
