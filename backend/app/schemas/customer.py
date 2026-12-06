from decimal import Decimal

from pydantic import BaseModel, Field


class CustomerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    phone: str | None = None


class CustomerOut(BaseModel):
    id: int
    name: str
    phone: str | None
    total_purchases: Decimal
    total_paid: Decimal
    balance_due: Decimal

    model_config = {"from_attributes": True}


class PaymentCreate(BaseModel):
    amount: Decimal = Field(gt=0)
    method: str = Field(default="cash", pattern="^(cash|upi|other)$")
    note: str | None = None