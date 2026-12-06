from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.boutique import OfflineSale
from app.models.entities import Product
from app.services.inventory import record_stock_movement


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

    unit_sell = selling_price if selling_price is not None else product.selling_price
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