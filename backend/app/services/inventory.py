from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.entities import Product, Sale, SaleItem, StockMovement


def record_stock_movement(
    db: Session,
    product: Product,
    quantity_delta: int,
    movement_type: str,
    reference: str | None = None,
    note: str | None = None,
) -> None:
    product.stock_quantity += quantity_delta
    if product.stock_quantity < 0:
        raise ValueError("Insufficient stock")
    db.add(
        StockMovement(
            product_id=product.id,
            quantity_delta=quantity_delta,
            movement_type=movement_type,
            reference=reference,
            note=note,
        )
    )


def product_sales_velocity(db: Session, product_id: int, days: int = 30) -> float:
    since = datetime.now(timezone.utc) - timedelta(days=days)
    total_qty = (
        db.query(func.coalesce(func.sum(SaleItem.quantity), 0))
        .join(Sale, SaleItem.sale_id == Sale.id)
        .filter(SaleItem.product_id == product_id, Sale.created_at >= since)
        .scalar()
    )
    return float(total_qty or 0) / max(days, 1)


def enrich_product_metrics(db: Session, product: Product) -> dict:
    avg = product_sales_velocity(db, product.id, days=14)
    days_left = None
    if avg > 0 and product.stock_quantity > 0:
        days_left = round(product.stock_quantity / avg, 1)
    return {
        "is_low_stock": product.stock_quantity <= product.low_stock_limit,
        "avg_daily_sales": round(avg, 2) if avg > 0 else None,
        "days_until_stockout": days_left,
    }


def product_to_out(db: Session, product: Product) -> dict:
    data = {
        "id": product.id,
        "name": product.name,
        "barcode": product.barcode,
        "purchase_price": product.purchase_price,
        "selling_price": product.selling_price,
        "stock_quantity": product.stock_quantity,
        "low_stock_limit": product.low_stock_limit,
        "unit": product.unit,
    }
    data.update(enrich_product_metrics(db, product))
    return data