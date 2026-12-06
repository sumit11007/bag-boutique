from decimal import Decimal

from pydantic import BaseModel, Field


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    barcode: str | None = None
    purchase_price: Decimal = Field(ge=0)
    selling_price: Decimal = Field(ge=0)
    stock_quantity: int = Field(ge=0, default=0)
    low_stock_limit: int = Field(ge=0, default=5)
    unit: str = "pcs"


class ProductUpdate(BaseModel):
    name: str | None = None
    barcode: str | None = None
    purchase_price: Decimal | None = Field(default=None, ge=0)
    selling_price: Decimal | None = Field(default=None, ge=0)
    stock_quantity: int | None = Field(default=None, ge=0)
    low_stock_limit: int | None = Field(default=None, ge=0)
    unit: str | None = None


class StockAdjust(BaseModel):
    quantity_delta: int
    movement_type: str = Field(pattern="^(purchase|adjustment|damage|return)$")
    note: str | None = None


class ProductOut(BaseModel):
    id: int
    name: str
    barcode: str | None
    purchase_price: Decimal
    selling_price: Decimal
    stock_quantity: int
    low_stock_limit: int
    unit: str
    is_low_stock: bool = False
    avg_daily_sales: float | None = None
    days_until_stockout: float | None = None

    model_config = {"from_attributes": True}