from sqlalchemy.orm import Session

from app.repositories.business_setting_repository import (
    create_settings,
    get_settings,
    update_settings,
)


def get_or_create_settings(db: Session):
    settings = get_settings(db)

    if settings:
        return settings

    return create_settings(
        db,
        {
            "business_name": "YOUR SHOP",
            "tax_percent": 18,
        },
    )


def update_business_settings(
    db: Session,
    data: dict,
):
    settings = get_or_create_settings(db)

    return update_settings(
        db,
        settings,
        data,
    )