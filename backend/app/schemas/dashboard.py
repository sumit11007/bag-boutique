from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class DashboardSummary(BaseModel):
    shop_name: str
    today_sales: Decimal
    today_profit: Decimal
    today_bills: int
    low_stock_count: int
    pending_payments: Decimal
    customers_with_due: int
    amount_cash_today: Decimal
    amount_upi_today: Decimal
    amount_credit_today: Decimal


class MorningBrief(BaseModel):
    greeting: str
    yesterday_sales: Decimal
    yesterday_profit: Decimal
    sales_change_percent: float | None
    low_stock_products: list[str]
    customers_owing: int
    total_owed: Decimal


class AskShopResponse(BaseModel):
    question: str
    answer: str


class RecentSaleRow(BaseModel):
    id: int
    invoice_number: str
    total: Decimal
    payment_mode: str
    created_at: datetime
    customer_name: str | None