from decimal import Decimal

from pydantic import BaseModel, Field


class BusinessSettingUpdate(BaseModel):
    business_name: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    email: str | None = Field(default=None, max_length=255)
    address: str | None = None
    gstin: str | None = Field(default=None, max_length=20)
    tax_percent: Decimal = Field(default=18, ge=0, le=100)


class BusinessSettingResponse(BaseModel):
    id: int
    business_name: str
    phone: str | None
    email: str | None
    address: str | None
    gstin: str | None
    tax_percent: Decimal
    logo_path: str | None

    model_config = {
        "from_attributes": True
    }