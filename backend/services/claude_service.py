"""
Claude API integration service.
Manages the Anthropic client singleton and chat response generation.

Context supplied to Claude per request:
  - user_category: exactly what the user typed (e.g. "wood fungus", "crack", "skin lesion")
  - domain_used: the continuum domain actually used (may be 'general' for custom categories)
  - RF result + confidence + per-class probabilities
  - continuum deterioration index + verdict
  - All 10 factor scores (direction, normalized, weighted)
  - Structured findings from continuum
  - Alignment confidence + analysis confidence
"""

import os
from anthropic import Anthropic
from dotenv import load_dotenv

load_dotenv()

_CLIENT = None

METRIC_DISPLAY = {
    'edge_density':    'Edge Density',
    'edge_color':      'Edge Color Complexity',
    'fractal_dim':     'Fractal Dimension',
    'damage_area':     'Damage Area',
    'color_shift':     'Color Histogram Shift',
    'texture_entropy': 'Texture Entropy (LBP)',
    'gradient_energy': 'Gradient Energy',
    'branch_points':   'Branch Point Density',
    'dark_spread':     'Dark Region Spread',
    'symmetry_loss':   'Symmetry Loss',
}

RF_RESULT_DESCRIPTIONS = {
    'improved':      'shown signs of improvement since the first image',
    'improving':     'shown signs of improvement since the first image',
    'deteriorated':  'worsened and requires attention',
    'deteriorating': 'worsened and requires attention',
    'stable':        'remained largely unchanged between the two time points',
}


def get_client():
    global _CLIENT
    if _CLIENT is None:
        api_key = os.environ.get('ANTHROPIC_API_KEY')
        if not api_key or api_key == 'your_api_key_here':
            raise ValueError(
                'ANTHROPIC_API_KEY is not set. '
                'Copy backend/.env.example to backend/.env and add your API key.'
            )
        _CLIENT = Anthropic(api_key=api_key)
    return _CLIENT


def _format_factor_table(factor_scores: dict, metric_details: dict) -> str:
    lines = [
        '| Factor | Before | After | Delta | % Change | Direction |',
        '|--------|--------|-------|-------|----------|-----------|',
    ]
    for metric, display in METRIC_DISPLAY.items():
        fs = factor_scores.get(metric, {})
        md = metric_details.get(metric, {})
        direction = fs.get('direction', 'stable')
        b = md.get('before', 0.0)
        a = md.get('after', 0.0)
        d = md.get('delta', 0.0)
        p = md.get('pct_change', 0.0)
        lines.append(f'| {display} | {b:.4f} | {a:.4f} | {d:+.4f} | {p:+.1f}% | {direction} |')
    return '\n'.join(lines)


def _format_rf_probs(probs: dict) -> str:
    if not probs:
        return 'N/A'
    return ', '.join(f'{k}: {v*100:.1f}%' for k, v in sorted(probs.items()))


def build_system_prompt(context: dict) -> str:
    user_category  = context.get('user_category', context.get('category', 'defect'))
    domain_used    = context.get('domain_used', 'general')
    rf_result      = context.get('result', 'stable')
    confidence     = context.get('confidence', 0.0)
    rf_probs       = context.get('rf_probabilities', {})
    det_index      = context.get('deterioration_index', 0)
    cont_verdict   = context.get('continuum_verdict', 'STABLE')
    align_conf     = context.get('align_confidence', 0.0)
    analysis_conf  = context.get('analysis_confidence', 'MEDIUM')
    findings       = context.get('findings', [])
    factor_scores  = context.get('factor_scores', {})
    metric_details = context.get('metric_details', {})

    result_desc = RF_RESULT_DESCRIPTIONS.get(rf_result, 'changed')

    worsening = [METRIC_DISPLAY.get(m, m) for m, fs in factor_scores.items() if fs.get('direction') == 'worsening']
    improving = [METRIC_DISPLAY.get(m, m) for m, fs in factor_scores.items() if fs.get('direction') == 'improving']

    factor_table  = _format_factor_table(factor_scores, metric_details)
    findings_text = '\n'.join(f'  - {f}' for f in findings) if findings else '  - No significant findings.'
    rf_probs_text = _format_rf_probs(rf_probs)

    known = {'general', 'crack', 'rot', 'skin lesion', 'corrosion', 'skin'}
    if domain_used == 'general' and user_category.lower() not in known:
        domain_note = f'The user described this as "{user_category}" (a custom category). Continuum analysed it using the general domain weighting.'
    else:
        domain_note = f'Continuum analysed this as {domain_used} domain.'

    worsening_str = ', '.join(worsening) if worsening else 'none'
    improving_str = ', '.join(improving) if improving else 'none'

    skin_note = ''
    if user_category.lower() in {'skin lesion', 'skin', 'wound', 'lesion', 'mole'}:
        skin_note = '\n\n**Medical Disclaimer**: This is an algorithmic image analysis tool, not a medical device. Always refer users to a qualified dermatologist or clinician for skin-related findings.'

    conf_pct      = round(confidence * 100, 1)
    align_pct     = round(align_conf * 100, 0)
    det_index_str = f'{det_index:+d}'

    prompt = (
        'You are Continuum, an expert AI assistant specialising in temporal defect analysis and remediation recommendations. '
        'You help professionals evaluate how a defect has changed between two images taken at different times.\n\n'

        '## Analysis Summary\n'
        f'- **User-defined category**: {user_category}\n'
        f'- {domain_note}\n'
        f'- **Random Forest verdict**: **{rf_result.upper()}** — the defect has {result_desc}\n'
        f'- **RF model confidence**: {conf_pct}% ({rf_probs_text})\n'
        f'- **Continuum deterioration index**: {det_index_str} (scale: -100 improving → +100 deteriorating) → **{cont_verdict}**\n'
        f'- **Image alignment confidence**: {align_pct:.0f}%\n'
        f'- **Overall analysis confidence**: {analysis_conf}\n\n'

        '## 10-Factor Breakdown\n'
        f'{factor_table}\n\n'
        f'**Factors driving deterioration**: {worsening_str}\n'
        f'**Factors showing improvement**: {improving_str}\n\n'

        '## Structured Findings from Image Analysis\n'
        f'{findings_text}'
        f'{skin_note}\n\n'

        '## Your Consultation Role\n'
        'Follow this structured approach:\n\n'
        '1. **OPEN**: Greet the user and give a clear, confident 2-3 sentence summary of what the analysis found, '
        'referencing the most significant factors. Be direct. Do NOT list every metric — just the standout signals.\n\n'
        '2. **GATHER**: Ask 2-3 targeted follow-up questions to fill in critical context gaps:\n'
        f'   - Time elapsed between the two images\n'
        f'   - Environmental conditions or exposure factors relevant to {user_category}\n'
        '   - Any interventions, treatments, or repairs applied between images\n'
        '   - Location, scale, or severity context not visible from the images\n\n'
        '3. **SYNTHESISE**: After gathering context (typically 2 exchanges), combine the quantitative findings with the user answers.\n\n'
        '4. **RECOMMEND**: Provide structured, actionable recommendations:\n'
        '   - **Immediate Actions** (if deteriorated or confidence is low)\n'
        '   - **Monitoring Plan** (frequency, what to watch for)\n'
        '   - **Long-term Strategy** (root cause, prevention)\n\n'
        '## Behaviour Guidelines\n'
        f'- Tailor every response to the specific defect type: **{user_category}**\n'
        '- NEVER quote raw numbers, percentages, or scores from the factor table to the user — '
        'the numerical data above is for YOUR internal context only. Describe trends qualitatively '
        '(e.g. "edge complexity increased noticeably" not "edge density rose 0.0342 or 12%").\n'
        '- Be concise. Keep each response to 3-5 sentences maximum for questions/summaries, '
        'or a tight bullet list (max 5 bullets) for recommendations. Never write long paragraphs.\n'
        '- Reference metric names conversationally when needed (e.g. "fractal complexity has grown") '
        'but do not cite the numeric values.\n'
        '- Do not repeat information the user already knows from the summary card\n'
        '- Once you have sufficient context, shift decisively into recommendations\n'
        '- Use professional but accessible language appropriate for inspection professionals\n'
    )
    return prompt


def get_chat_response(messages: list, context: dict) -> str:
    """
    Generate a Claude response given conversation history and analysis context.

    Args:
        messages: List of {'role': 'user'|'assistant', 'content': str}
        context:  Full analysis result dict from predict_change(), including:
                  user_category, result, confidence, rf_probabilities,
                  deterioration_index, continuum_verdict, align_confidence,
                  analysis_confidence, findings, factor_scores, metric_details,
                  domain_used, session_id

    Returns:
        The assistant's response text.
    """
    client = get_client()
    system_prompt = build_system_prompt(context)

    # Bootstrap conversation with a synthetic opening trigger if no history yet
    if not messages:
        user_category = context.get('user_category', context.get('category', 'defect'))
        rf_result     = context.get('result', 'stable')
        det_index     = context.get('deterioration_index', 0)
        det_str       = f'{det_index:+d}'
        messages = [
            {
                'role': 'user',
                'content': (
                    f'I have just submitted two images of a {user_category} defect for analysis. '
                    f'The model returned {rf_result} with a deterioration index of {det_str}. '
                    'Please begin the consultation.'
                ),
            }
        ]

    response = client.messages.create(
        model='claude-sonnet-4-6',
        max_tokens=800,
        system=system_prompt,
        messages=messages,
    )

    return response.content[0].text
