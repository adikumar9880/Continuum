from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from model.predictor import predict_change

router = APIRouter()


@router.post('/analyze')
async def analyze(
    before_image: UploadFile = File(..., description='Image taken before the defect change'),
    after_image: UploadFile = File(..., description='Image taken after the defect change'),
    category: str = Form(..., description='Defect category as entered by the user'),
):
    """
    Analyze temporal changes between two images of the same defect.

    Pipeline:
      1. Run continuum.analyze() with the appropriate domain (custom → 'general')
      2. Pass features to the trained Random Forest → 'improved'|'deteriorated'|'stable'
      3. Return full structured result including metric details, findings, and factor scores
         for use in the Claude consultation.
    """
    if not before_image.content_type or not before_image.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail='before_image must be an image file')
    if not after_image.content_type or not after_image.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail='after_image must be an image file')
    if not category.strip():
        raise HTTPException(status_code=400, detail='category cannot be empty')

    try:
        before_bytes = await before_image.read()
        after_bytes = await after_image.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f'Failed to read uploaded images: {e}')

    if not before_bytes:
        raise HTTPException(status_code=400, detail='before_image is empty')
    if not after_bytes:
        raise HTTPException(status_code=400, detail='after_image is empty')

    try:
        result = predict_change(before_bytes, after_bytes, user_category=category.strip())
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Analysis pipeline failed: {e}')

    return result
