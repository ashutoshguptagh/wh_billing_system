from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class InvoiceItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
    discount: Decimal = Field(default=0, ge=0)


class PaymentCreate(BaseModel):
    amount: Decimal = Field(gt=0)
    payment_method: str
    payment_reference: str | None = None
    notes: str | None = None


class InvoiceCreate(BaseModel):
    customer_id: int | None = None

    items: list[InvoiceItemCreate] = Field(
        min_length=1
    )

    discount: Decimal = Field(
        default=0,
        ge=0
    )

    payment: PaymentCreate | None = None

    notes: str | None = None


class InvoiceItemResponse(BaseModel):
    id: int
    product_id: int | None
    product_name: str
    unit_price: Decimal
    quantity: int
    discount: Decimal
    line_total: Decimal


class InvoiceResponse(BaseModel):
    id: int
    invoice_number: str
    customer_id: int | None

    subtotal: Decimal
    discount: Decimal
    tax_percent: Decimal
    tax: Decimal
    total: Decimal

    payment_status: str
    payment_method: str | None
    notes: str | None
    created_at: datetime

    items: list[InvoiceItemResponse]