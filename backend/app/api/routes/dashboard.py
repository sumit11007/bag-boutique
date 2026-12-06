from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import func

from app.api.deps import CurrentBusiness, DbSession
from app.models.entities import Customer, Product, Sale
from app.schemas.dashboard import AskShopResponse, DashboardSummary, MorningBrief, RecentSaleRow
from app.services.assistant import answer_shop_question

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def day_bounds(offset_days: int = 0):
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=offset_days)).replace(hour=0, minute=0, second=0, microsecond=0)
    end = start + timedelta(days=1)
    return start, end


@router.get("/summary", response_model=DashboardSummary)
def summary(db: DbSession, business: CurrentBusiness):
    start, end = day_bounds(0)
    sales_q = db.query(Sale).filter(Sale.business_id == business.id, Sale.created_at >= start, Sale.created_at < end)
    today_sales = sales_q.with_entities(func.coalesce(func.sum(Sale.total), 0)).scalar()
    today_profit = sales_q.with_entities(func.coalesce(func.sum(Sale.total - Sale.cost_total), 0)).scalar()
    today_bills = sales_q.count()
    cash = sales_q.with_entities(func.coalesce(func.sum(Sale.amount_cash), 0)).scalar()
    upi = sales_q.with_entities(func.coalesce(func.sum(Sale.amount_upi), 0)).scalar()
    credit = sales_q.with_entities(func.coalesce(func.sum(Sale.amount_credit), 0)).scalar()
    low_stock = (
        db.query(Product)
        .filter(Product.business_id == business.id, Product.stock_quantity <= Product.low_stock_limit)
        .count()
    )
    pending = (
        db.query(func.coalesce(func.sum(Customer.balance_due), 0))
        .filter(Customer.business_id == business.id)
        .scalar()
    )
    owing_count = db.query(Customer).filter(Customer.business_id == business.id, Customer.balance_due > 0).count()
    return DashboardSummary(
        shop_name=business.name,
        today_sales=Decimal(today_sales),
        today_profit=Decimal(today_profit),
        today_bills=today_bills,
        low_stock_count=low_stock,
        pending_payments=Decimal(pending),
        customers_with_due=owing_count,
        amount_cash_today=Decimal(cash),
        amount_upi_today=Decimal(upi),
        amount_credit_today=Decimal(credit),
    )


@router.get("/morning-brief", response_model=MorningBrief)
def morning_brief(db: DbSession, business: CurrentBusiness):
    y_start, y_end = day_bounds(1)
    d_start, d_end = day_bounds(2)

    def totals(start, end):
        q = db.query(Sale).filter(Sale.business_id == business.id, Sale.created_at >= start, Sale.created_at < end)
        sales = q.with_entities(func.coalesce(func.sum(Sale.total), 0)).scalar()
        profit = q.with_entities(func.coalesce(func.sum(Sale.total - Sale.cost_total), 0)).scalar()
        return Decimal(sales), Decimal(profit)

    y_sales, y_profit = totals(y_start, y_end)
    d_sales, _ = totals(d_start, d_end)
    change = None
    if d_sales > 0:
        change = round(float((y_sales - d_sales) / d_sales * 100), 1)

    low = (
        db.query(Product)
        .filter(Product.business_id == business.id, Product.stock_quantity <= Product.low_stock_limit)
        .limit(5)
        .all()
    )
    owing = db.query(Customer).filter(Customer.business_id == business.id, Customer.balance_due > 0).count()
    total_owed = (
        db.query(func.coalesce(func.sum(Customer.balance_due), 0))
        .filter(Customer.business_id == business.id)
        .scalar()
    )
    hour = datetime.now().hour
    greeting = "Good morning" if hour < 12 else "Good afternoon" if hour < 17 else "Good evening"
    return MorningBrief(
        greeting=f"{greeting} 👋",
        yesterday_sales=y_sales,
        yesterday_profit=y_profit,
        sales_change_percent=change,
        low_stock_products=[p.name for p in low],
        customers_owing=owing,
        total_owed=Decimal(total_owed),
    )


@router.get("/recent-sales", response_model=list[RecentSaleRow])
def recent_sales(db: DbSession, business: CurrentBusiness):
    sales = (
        db.query(Sale)
        .filter(Sale.business_id == business.id)
        .order_by(Sale.created_at.desc())
        .limit(8)
        .all()
    )
    rows = []
    for s in sales:
        name = None
        if s.customer_id:
            c = db.query(Customer).filter(Customer.id == s.customer_id).first()
            name = c.name if c else None
        rows.append(
            RecentSaleRow(
                id=s.id,
                invoice_number=s.invoice_number,
                total=s.total,
                payment_mode=s.payment_mode,
                created_at=s.created_at,
                customer_name=name,
            )
        )
    return rows


class AskBody(BaseModel):
    question: str


@router.post("/ask", response_model=AskShopResponse)
def ask_shop(body: AskBody, db: DbSession, business: CurrentBusiness):
    answer = answer_shop_question(db, business.id, body.question)
    return AskShopResponse(question=body.question, answer=answer)