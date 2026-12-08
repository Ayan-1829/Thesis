# Worked thesis: code and results

Replication of V. Vakil et al., "Explainable predictions of different machine learning algorithms used to predict
Early Stage diabetes", arXiv:2111.09939 (2021), on the UCI Early Stage Diabetes Risk Prediction dataset
(https://archive.ics.uci.edu/dataset/529, CC BY 4.0, doi:10.24432/C5VG8H).

1. Download `diabetes_data_upload.csv` from the UCI page above.
2. `pip install scikit-learn pandas numpy scipy xgboost matplotlib`
3. `python experiment.py diabetes_data_upload.csv results.json`   (about 5 minutes on a laptop)
4. `python figures.py results.json figs`

`results.json` here is the output the worked thesis and the paper were generated from.
`paper-latex.zip` holds the paper in five publication formats (IEEE, ACM, Springer LNCS, Elsevier, NeurIPS).
