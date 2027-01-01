
from decimal import Decimal
from pydantic import BaseModel, Field


class ProductCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=150)
    description: str | None = None
    category: str | None = None

    selling_price: Decimal = Field(gt=0)
    cost_price: Decimal | None = Field(default=None, ge=0)

    stock_quantity: int = Field(default=0, ge=0)
    low_stock_threshold: int = Field(default=5, ge=0)


class ProductUpdate(BaseModel):
    sku: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    category: str | None = None

    selling_price: Decimal | None = Field(default=None, gt=0)
    cost_price: Decimal | None = Field(default=None, ge=0)

    stock_quantity: int | None = Field(default=None, ge=0)
    low_stock_threshold: int | None = Field(default=None, ge=0)
    is_active: bool | None = None


class ProductResponse(BaseModel):
    id: int
    sku: str
    name: str
    description: str | None
    category: str | None
    selling_price: Decimal
    cost_price: Decimal | None
    stock_quantity: int
    low_stock_threshold: int
    is_active: bool

    model_config = {
        "from_attributes": True
    }
