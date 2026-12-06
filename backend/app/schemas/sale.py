from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class SaleLineIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1)


class SaleCreate(BaseModel):
    items: list[SaleLineIn] = Field(min_length=1)
    customer_id: int | None = None
    discount: Decimal = Field(default=Decimal("0"), ge=0)
    amount_cash: Decimal = Field(default=Decimal("0"), ge=0)
    amount_upi: Decimal = Field(default=Decimal("0"), ge=0)
    amount_credit: Decimal = Field(default=Decimal("0"), ge=0)
    notes: str | None = None


class SaleItemOut(BaseModel):
    id: int
    product_id: int
    product_name: str
    quantity: int
    unit_price: Decimal
    line_total: Decimal

    model_config = {"from_attributes": True}


class SaleOut(BaseModel):
    id: int
    invoice_number: str
    customer_id: int | None
    customer_name: str | None = None
    subtotal: Decimal
    discount: Decimal
    total: Decimal
    amount_cash: Decimal
    amount_upi: Decimal
    amount_credit: Decimal
    payment_mode: str
    created_at: datetime
    items: list[SaleItemOut]

    model_config = {"from_attributes": True}