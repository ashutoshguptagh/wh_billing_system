from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.business_setting import BusinessSetting


def get_settings(db: Session) -> BusinessSetting | None:
    return db.scalar(
        select(BusinessSetting)
        .where(BusinessSetting.id == 1)
    )


def create_settings(
    db: Session,
    data: dict,
) -> BusinessSetting:
    settings = BusinessSetting(
        id=1,
        **data,
    )

    db.add(settings)
    db.commit()
    db.refresh(settings)

    return settings


def update_settings(
    db: Session,
    settings: BusinessSetting,
    data: dict,
) -> BusinessSetting:
    for key, value in data.items():
        setattr(settings, key, value)

    db.commit()
    db.refresh(settings)

    return settings