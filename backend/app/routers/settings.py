from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.business_setting import (
    BusinessSettingResponse,
    BusinessSettingUpdate,
)
from app.services.business_setting_service import (
    get_or_create_settings,
    update_business_settings,
)


router = APIRouter(
    prefix="/settings",
    tags=["Business Settings"],
)


@router.get(
    "/",
    response_model=BusinessSettingResponse,
)
def get_business_settings(
    db: Session = Depends(get_db),
):
    return get_or_create_settings(db)


@router.put(
    "/",
    response_model=BusinessSettingResponse,
)
def update_settings(
    data: BusinessSettingUpdate,
    db: Session = Depends(get_db),
):
    return update_business_settings(
        db,
        data.model_dump(exclude_unset=True),
    )