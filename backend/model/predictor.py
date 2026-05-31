"""
Model predictor module.

Pipeline:
1. Write uploaded image bytes to temp files (continuum.analyze() needs file paths)
2. Map user category to continuum domain (custom → 'general')
3. Run continuum.analyze() — extracts 10 domain-weighted metrics
4. Build the 42-feature vector from the analyze() result
5. Run the Random Forest (rf_model.joblib) → classification + probabilities
6. Return structured result containing RF verdict, confidence, all factor scores,
   findings, deterioration index, and the full analyze dict (minus numpy arrays)
"""

import os
import sys
import json
import tempfile
import numpy as np
import joblib
from pathlib import Path

# ── Make sure the backend root is on the path so continuum.py is importable ──
_BACKEND_DIR = Path(__file__).parent.parent
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

import continuum as _continuum

# ── Constants matching pipeline.py ───────────────────────────────────────────
METRICS = [
    'edge_density', 'edge_color', 'fractal_dim', 'damage_area',
    'color_shift', 'texture_entropy', 'gradient_energy',
    'branch_points', 'dark_spread', 'symmetry_loss',
]

FEATURE_COLS = (
    [f'{m}_{s}' for m in METRICS for s in ('before', 'after', 'delta', 'pct_change')]
    + ['deterioration_index', 'align_conf']
)

# Valid continuum domains; anything else falls back to 'general'
VALID_DOMAINS = set(_continuum.DOMAINS.keys())

# ── Singleton RF model bundle ─────────────────────────────────────────────────
_BUNDLE = None   # {'model': rf, 'label_encoder': le, 'feature_cols': [...]}


def get_bundle() -> dict:
    global _BUNDLE
    if _BUNDLE is None:
        model_path = os.environ.get('MODEL_PATH', 'model/rf_model.joblib')
        resolved = _BACKEND_DIR / model_path
        if not resolved.exists():
            raise FileNotFoundError(
                f"RF model not found at {resolved}. "
                "Train the model with pipeline.py and place rf_model.joblib in backend/model/."
            )
        _BUNDLE = joblib.load(str(resolved))
    return _BUNDLE


# ── Feature extraction from continuum result ─────────────────────────────────

def build_feature_vector(analysis: dict) -> np.ndarray:
    """
    Flatten the continuum.analyze() result into the 42-element feature vector
    expected by the trained Random Forest (matches pipeline.py's FEATURE_COLS).
    """
    results = analysis.get('results', {})
    feats: dict = {}

    for metric in METRICS:
        r = results.get(metric, {})
        feats[f'{metric}_before']     = float(r.get('before', 0.0) or 0.0)
        feats[f'{metric}_after']      = float(r.get('after',  0.0) or 0.0)
        feats[f'{metric}_delta']      = float(r.get('delta',  0.0) or 0.0)
        feats[f'{metric}_pct_change'] = float(r.get('pct_change', 0.0) or 0.0)

    feats['deterioration_index'] = float(analysis.get('deterioration_index', 0) or 0)
    feats['align_conf']          = float(analysis.get('align_conf', 0.0) or 0.0)

    # Build in canonical column order; replace any NaN with 0
    vec = np.array([feats.get(col, 0.0) for col in FEATURE_COLS], dtype=np.float64)
    vec = np.nan_to_num(vec, nan=0.0, posinf=1.0, neginf=-1.0)
    return vec


# ── Serialize analysis (strip numpy arrays for JSON transport) ────────────────

def _safe_value(v):
    """Convert a value to something JSON-serialisable."""
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.floating,)):
        return float(v)
    if isinstance(v, np.ndarray):
        return None  # drop raw image arrays
    return v


def serialize_analysis(analysis: dict) -> dict:
    """
    Return a JSON-safe dict from continuum.analyze() output.
    Drops numpy arrays (images, edge maps, masks, heatmaps) and
    converts numpy scalars to Python native types.
    """
    DROP_KEYS = {'delta_heatmap', 'delta_composite', 'edges_b', 'edges_a',
                 'mask_b', 'mask_a', 'img_b', 'img_a'}

    out = {}
    for k, v in analysis.items():
        if k in DROP_KEYS:
            continue
        if isinstance(v, dict):
            inner = {}
            for ik, iv in v.items():
                sv = _safe_value(iv)
                if sv is not None:
                    inner[ik] = sv
            # Special case: per-metric results have nested hue_hist arrays — drop them
            if 'hue_hist_b' in inner:
                del inner['hue_hist_b']
            if 'hue_hist_a' in inner:
                del inner['hue_hist_a']
            out[k] = inner
        elif isinstance(v, list):
            out[k] = v  # findings list — already strings
        else:
            sv = _safe_value(v)
            if sv is not None:
                out[k] = sv
    return out


# ── Main predict function ─────────────────────────────────────────────────────

def predict_change(before_bytes: bytes, after_bytes: bytes, user_category: str) -> dict:
    """
    Full pipeline: continuum.analyze() → feature extraction → RF classification.

    Args:
        before_bytes: raw bytes of the 'before' image
        after_bytes:  raw bytes of the 'after' image
        user_category: the category exactly as the user typed it (may be custom)

    Returns:
        {
          'result':               'improved' | 'deteriorated' | 'stable',
          'confidence':           float,
          'rf_probabilities':     {'improved': float, 'deteriorated': float, 'stable': float},
          'deterioration_index':  int   (-100 … +100),
          'continuum_verdict':    str   ('IMPROVING' | 'STABLE' | 'DETERIORATING'),
          'align_confidence':     float,
          'analysis_confidence':  str   ('HIGH' | 'MEDIUM' | 'LOW'),
          'findings':             [str, …],
          'factor_scores':        {metric: {normalized, weighted, direction}, …},
          'metric_details':       {metric: {before, after, delta, pct_change, label}, …},
          'domain_used':          str,   # the domain passed to continuum (may be 'general')
          'user_category':        str,   # the original user input, verbatim
        }
    """
    # Map user category to a valid continuum domain
    category_lower = user_category.strip().lower()
    domain = category_lower if category_lower in VALID_DOMAINS else 'general'

    # Write temp files — continuum.analyze() accepts file paths, not bytes
    with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as f_before:
        f_before.write(before_bytes)
        before_path = f_before.name

    with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as f_after:
        f_after.write(after_bytes)
        after_path = f_after.name

    try:
        # Run the algorithmic continuum analysis (suppresses stdout from continuum.py)
        import io as _io, contextlib
        stdout_trap = _io.StringIO()
        with contextlib.redirect_stdout(stdout_trap):
            analysis = _continuum.analyze(before_path, after_path, domain=domain)
    finally:
        try:
            os.unlink(before_path)
            os.unlink(after_path)
        except OSError:
            pass

    # Build 42-feature vector for the RF model
    feature_vec = build_feature_vector(analysis).reshape(1, -1)

    # Run RF model
    bundle = get_bundle()
    rf = bundle['model']
    le = bundle['label_encoder']

    rf_pred_encoded = rf.predict(feature_vec)[0]
    rf_label: str = le.inverse_transform([rf_pred_encoded])[0]
    proba: np.ndarray = rf.predict_proba(feature_vec)[0]
    class_probs = {str(cls): round(float(p), 4) for cls, p in zip(le.classes_, proba)}
    confidence = round(float(np.max(proba)), 4)

    # Map RF label to our API's result enum.
    # The trained RF may use uppercase labels (DETERIORATING, STABLE, IMPROVING)
    # or lowercase (deteriorated, stable, improved) depending on the training CSV.
    label_map = {
        'improved':     'improved',
        'improving':    'improved',
        'deteriorated': 'deteriorated',
        'deteriorating':'deteriorated',
        'stable':       'stable',
    }
    api_result = label_map.get(rf_label.lower(), rf_label.lower())

    # Collect metric details (JSON-safe)
    metric_details = {}
    for metric in METRICS:
        r = analysis['results'].get(metric, {})
        metric_details[metric] = {
            'before':     round(float(r.get('before', 0.0) or 0.0), 5),
            'after':      round(float(r.get('after', 0.0) or 0.0), 5),
            'delta':      round(float(r.get('delta', 0.0) or 0.0), 5),
            'pct_change': round(float(r.get('pct_change', 0.0) or 0.0), 2),
            'label':      r.get('label', metric),
            'description': r.get('description', ''),
        }

    # Factor scores (drop numpy scalars)
    factor_scores_clean = {}
    for k, fs in analysis.get('factor_scores', {}).items():
        factor_scores_clean[k] = {
            'normalized': round(float(fs.get('normalized', 0.0)), 5),
            'weighted':   round(float(fs.get('weighted', 0.0)), 5),
            'direction':  str(fs.get('direction', 'stable')),
        }

    return {
        'result':              api_result,
        'confidence':          confidence,
        'rf_probabilities':    class_probs,
        'deterioration_index': int(analysis.get('deterioration_index', 0)),
        'continuum_verdict':   str(analysis.get('verdict', 'STABLE')),
        'align_confidence':    round(float(analysis.get('align_conf', 0.0)), 4),
        'analysis_confidence': str(analysis.get('confidence', 'MEDIUM')),
        'findings':            list(analysis.get('findings', [])),
        'factor_scores':       factor_scores_clean,
        'metric_details':      metric_details,
        'domain_used':         domain,
        'user_category':       user_category,
    }
