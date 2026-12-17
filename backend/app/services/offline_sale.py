from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.boutique import OfflineSale
from app.models.entities import Product
from app.services.inventory import record_stock_movement
from app.services.pricing import sale_price


def record_offline_sale(
    db: Session,
    business_id: int,
    product_id: int,
    quantity: int,
    selling_price: Decimal | None,
    payment_method: str,
    note: str | None,
) -> OfflineSale:
    product = (
        db.query(Product)
        .filter(Product.id == product_id, Product.business_id == business_id)
        .with_for_update()
        .first()
    )
    if not product:
        raise ValueError("Product not found")
    if quantity < 1:
        raise ValueError("Quantity must be at least 1")
    if product.stock_quantity < quantity:
        raise ValueError(f"Only {product.stock_quantity} in stock")

    unit_sell = selling_price if selling_price is not None else sale_price(product.selling_price, product.discount_percent)
    revenue = unit_sell * quantity
    cost = product.purchase_price * quantity
    profit = revenue - cost

    sale = OfflineSale(
        business_id=business_id,
        product_id=product.id,
        product_name=product.name,
        quantity=quantity,
        unit_purchase_price=product.purchase_price,
        unit_selling_price=unit_sell,
        revenue=revenue,
        cost=cost,
        profit=profit,
        payment_method=payment_method,
        note=note,
    )
    db.add(sale)
    db.flush()
    record_stock_movement(
        db,
        product,
        -quantity,
        "offline_sale",
        reference=f"OFF-{sale.id:05d}",
        note=note or "Offline sale",
    )
    db.commit()
    db.refresh(sale)
    return sale


def list_offline_sales(db: Session, business_id: int, product_id: int, limit: int = 8) -> list[OfflineSale]:
    return (
        db.query(OfflineSale)
        .filter(OfflineSale.business_id == business_id, OfflineSale.product_id == product_id)
        .order_by(OfflineSale.created_at.desc(), OfflineSale.id.desc())
        .limit(limit)
        .all()
    )


def undo_offline_sale(db: Session, business_id: int, product_id: int, sale_id: int) -> dict:
    sale = (
        db.query(OfflineSale)
        .filter(
            OfflineSale.id == sale_id,
            OfflineSale.business_id == business_id,
            OfflineSale.product_id == product_id,
        )
        .first()
    )
    if not sale:
        raise ValueError("Offline sale not found")
    product = (
        db.query(Product)
        .filter(Product.id == product_id, Product.business_id == business_id)
        .with_for_update()
        .first()
    )
    if not product:
        raise ValueError("Product not found")

    restored = sale.quantity
    record_stock_movement(
        db,
        product,
        restored,
        "offline_sale_undo",
        reference=f"OFF-{sale.id:05d}",
        note="Undid mistaken offline sale",
    )
    db.delete(sale)
    db.commit()
    db.refresh(product)
    return {"id": sale_id, "restored_quantity": restored, "stock_quantity": product.stock_quantity}