import re
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.entities import Customer, Product, Sale, SaleItem


def _today_bounds():
    now = datetime.now(timezone.utc)
    start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    return start, now


def answer_shop_question(db: Session, business_id: int, question: str) -> str:
    q = question.lower().strip()
    start, end = _today_bounds()

    if re.search(r"earn|sales|sold today|revenue today", q):
        sales = (
            db.query(func.coalesce(func.sum(Sale.total), 0))
            .filter(Sale.business_id == business_id, Sale.created_at >= start, Sale.created_at <= end)
            .scalar()
        )
        profit = (
            db.query(func.coalesce(func.sum(Sale.total - Sale.cost_total), 0))
            .filter(Sale.business_id == business_id, Sale.created_at >= start, Sale.created_at <= end)
            .scalar()
        )
        cash = (
            db.query(func.coalesce(func.sum(Sale.amount_cash), 0))
            .filter(Sale.business_id == business_id, Sale.created_at >= start)
            .scalar()
        )
        upi = (
            db.query(func.coalesce(func.sum(Sale.amount_upi), 0))
            .filter(Sale.business_id == business_id, Sale.created_at >= start)
            .scalar()
        )
        credit = (
            db.query(func.coalesce(func.sum(Sale.amount_credit), 0))
            .filter(Sale.business_id == business_id, Sale.created_at >= start)
            .scalar()
        )
        return (
            f"Today's sales: INR {Decimal(sales):,.2f}\n"
            f"Estimated profit: INR {Decimal(profit):,.2f}\n"
            f"Cash: INR {Decimal(cash):,.2f} | UPI: INR {Decimal(upi):,.2f} | Credit: INR {Decimal(credit):,.2f}"
        )

    if re.search(r"owe|outstanding|pending|due|credit balance", q):
        total = (
            db.query(func.coalesce(func.sum(Customer.balance_due), 0))
            .filter(Customer.business_id == business_id)
            .scalar()
        )
        count = db.query(Customer).filter(Customer.business_id == business_id, Customer.balance_due > 0).count()
        return f"{count} customers owe you a total of INR {Decimal(total):,.2f}."

    if re.search(r"low stock|stock out|running low", q):
        products = (
            db.query(Product)
            .filter(Product.business_id == business_id, Product.stock_quantity <= Product.low_stock_limit)
            .limit(10)
            .all()
        )
        if not products:
            return "All products are above low-stock limits."
        names = ", ".join(f"{p.name} ({p.stock_quantity} left)" for p in products)
        return f"Low stock items: {names}"

    if re.search(r"best|top|most sold", q):
        since = datetime.now(timezone.utc) - timedelta(days=30)
        row = (
            db.query(SaleItem.product_name, func.sum(SaleItem.quantity).label("qty"))
            .join(Sale)
            .filter(Sale.business_id == business_id, Sale.created_at >= since)
            .group_by(SaleItem.product_name)
            .order_by(func.sum(SaleItem.quantity).desc())
            .first()
        )
        if not row:
            return "No sales in the last 30 days yet."
        return f"Best seller this month: {row[0]} ({int(row[1])} units)."

    if re.search(r"profit last month|last month", q):
        now = datetime.now(timezone.utc)
        first_this = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        last_month_end = first_this - timedelta(seconds=1)
        last_month_start = last_month_end.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        profit = (
            db.query(func.coalesce(func.sum(Sale.total - Sale.cost_total), 0))
            .filter(
                Sale.business_id == business_id,
                Sale.created_at >= last_month_start,
                Sale.created_at <= last_month_end,
            )
            .scalar()
        )
        return f"Estimated profit last month: INR {Decimal(profit):,.2f}."

    return (
        "Try asking:\n"
        "• How much did I earn today?\n"
        "• Who owes me money?\n"
        "• Which products are low on stock?\n"
        "• What sold the most this month?"
    )