"""
Run this script once to generate the placeholder model file.
Usage: python model/create_placeholder_model.py

When your real model is ready, replace placeholder_model.joblib with your trained model.
The predictor.py expects the same interface:
  - Input: (1, 512) numpy array — 256 features per image (16x16 grayscale flatten)
  - Output: one of 'improved', 'deteriorated', 'stable'
  - predict_proba must be available for confidence scores
"""

import joblib
import numpy as np
from pathlib import Path
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier

# Feature dimensions: 256 per image (16x16 grayscale) × 2 images = 512
FEATURE_DIM = 512
CLASSES = ['improved', 'deteriorated', 'stable']
N_SAMPLES = 300
RANDOM_STATE = 42

rng = np.random.default_rng(RANDOM_STATE)
X = rng.random((N_SAMPLES, FEATURE_DIM)).astype(np.float32)

# Deterministic label assignment based on feature difference (before vs after halves)
# This gives a semi-meaningful placeholder behavior:
# - If after features > before features on average → "improved"
# - If after features < before features on average → "deteriorated"
# - Otherwise → "stable"
before_mean = X[:, :256].mean(axis=1)
after_mean = X[:, 256:].mean(axis=1)
delta = after_mean - before_mean
y = np.where(delta > 0.02, 'improved', np.where(delta < -0.02, 'deteriorated', 'stable'))

pipeline = Pipeline([
    ('scaler', StandardScaler()),
    ('clf', RandomForestClassifier(n_estimators=50, random_state=RANDOM_STATE)),
])
pipeline.fit(X, y)

output_path = Path(__file__).parent / 'placeholder_model.joblib'
joblib.dump(pipeline, output_path)
print(f"Placeholder model saved to {output_path}")
print(f"Class distribution: {dict(zip(*np.unique(y, return_counts=True)))}")
