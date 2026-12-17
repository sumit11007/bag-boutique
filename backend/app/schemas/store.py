from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, EmailStr, Field


class StoreInfoOut(BaseModel):
    name: str
    tagline: str | None
    phone: str | None
    email: str | None
    address: str | None
    city: str | None
    instagram: str | None


class CatalogProductOut(BaseModel):
    id: int
    name: str
    description: str | None
    category: str
    bag_code: str | None = None
    selling_price: Decimal
    discount_percent: int = 0
    stock_quantity: int
    image_url: str | None
    unit: str

    model_config = {"from_attributes": True}


class AdminProductOut(CatalogProductOut):
    purchase_price: Decimal


class ProductAiDraft(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    description: str | None = None
    category: str = Field(default="handbag", pattern="^(handbag|clutch|potli|sling)$")
    purchase_price: Decimal = Field(ge=0)
    selling_price: Decimal = Field(ge=0)
    stock_quantity: int = Field(ge=0, default=1)
    bag_code: str = Field(min_length=6, max_length=64)
    temp_image_token: str | None = None


class AiPriceSnapshot(BaseModel):
    purchase_price: Decimal
    selling_price: Decimal
    stock_quantity: int
    category: str
    bag_code: str
    description: str | None = None
    temp_image_token: str | None = None


class ProductAiPrepareOut(BaseModel):
    message: str
    awaiting_confirmation: bool
    draft: ProductAiDraft | None = None
    temp_image_token: str | None = None
    image_enhanced: bool = False
    suggested_name: str | None = None
    price_snapshot: AiPriceSnapshot | None = None


class ProductAiConfirm(BaseModel):
    draft: ProductAiDraft


class OfflineSaleRequest(BaseModel):
    quantity: int = Field(ge=1, le=50)
    selling_price: Decimal | None = Field(default=None, ge=0)
    payment_method: str = Field(default="cash", pattern="^(cash|upi|card)$")
    note: str | None = Field(default=None, max_length=500)


class OfflineSaleOut(BaseModel):
    id: int
    product_id: int
    product_name: str
    quantity: int
    unit_selling_price: Decimal
    revenue: Decimal
    profit: Decimal
    payment_method: str
    created_at: datetime

    model_config = {"from_attributes": True}


class CheckoutLine(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=20)


class CheckoutRequest(BaseModel):
    items: list[CheckoutLine] = Field(min_length=1)
    customer_name: str = Field(min_length=2, max_length=200)
    customer_phone: str = Field(min_length=8, max_length=20)
    customer_email: EmailStr | None = None
    address_line: str = Field(min_length=5)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str = Field(min_length=4, max_length=12)
    payment_method: str = Field(pattern="^(cod|online)$")
    notes: str | None = None


class CheckoutResponse(BaseModel):
    order_id: int
    order_number: str
    total: Decimal
    payment_status: str
    payment_method: str
    message: str


class PayOrderRequest(BaseModel):
    order_number: str


class StoreOrderOut(BaseModel):
    id: int
    order_number: str
    customer_name: str
    customer_phone: str
    total: Decimal
    status: str
    payment_status: str
    payment_method: str
    cancel_reason: str | None = None
    cancelled_at: datetime | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class CancelOrderRequest(BaseModel):
    reason: str = Field(min_length=5, max_length=500)


class CustomerRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    phone: str | None = None


class AdminCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    phone: str | None = None
    shop_name: str = Field(default="Sneha's Bag Boutique", min_length=2, max_length=200)


class AdminProductCreate(BaseModel):
    name: str
    description: str | None = None
    category: str = "handbag"
    purchase_price: Decimal = Field(ge=0, default=0)
    selling_price: Decimal = Field(ge=0)
    discount_percent: int = Field(ge=0, le=100, default=0)
    stock_quantity: int = Field(ge=0, default=0)
    low_stock_limit: int = Field(ge=0, default=3)
    is_published: bool = True


class HomeBannerOut(BaseModel):
    id: int
    title: str
    subtitle: str | None
    badge: str | None
    banner_kind: str
    cta_label: str | None
    link_url: str | None
    image_url: str
    sort_order: int
    is_active: bool
    product_id: int | None = None

    model_config = {"from_attributes": True}


class HomeBannerCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    subtitle: str | None = None
    badge: str | None = Field(default=None, max_length=80)
    banner_kind: str = Field(default="offer", pattern="^(offer|product|ad)$")
    cta_label: str | None = Field(default=None, max_length=60)
    link_url: str | None = None
    image_url: str = Field(min_length=1, max_length=512)
    sort_order: int = 0
    is_active: bool = True
    product_id: int | None = None


class HomeBannerUpdate(BaseModel):
    title: str | None = None
    subtitle: str | None = None
    badge: str | None = None
    banner_kind: str | None = Field(default=None, pattern="^(offer|product|ad)$")
    cta_label: str | None = None
    link_url: str | None = None
    image_url: str | None = None
    sort_order: int | None = None
    is_active: bool | None = None
    product_id: int | None = None


class AdminProductUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    category: str | None = None
    purchase_price: Decimal | None = Field(default=None, ge=0)
    selling_price: Decimal | None = Field(default=None, ge=0)
    discount_percent: int | None = Field(default=None, ge=0, le=100)
    stock_quantity: int | None = Field(default=None, ge=0)
    low_stock_limit: int | None = Field(default=None, ge=0)
    is_published: bool | None = None