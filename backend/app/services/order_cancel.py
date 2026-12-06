from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.boutique import StoreOrder, StoreOrderItem
from app.models.entities import Product
from app.services.inventory import record_stock_movement


def cancel_delivery_order(db: Session, order: StoreOrder, reason: str) -> StoreOrder:
    if order.status == "cancelled":
        raise ValueError("Order is already cancelled")
    if order.status == "delivered":
        raise ValueError("Delivered orders cannot be cancelled")

    items = db.query(StoreOrderItem).filter(StoreOrderItem.order_id == order.id).all()
    for line in items:
        product = (
            db.query(Product)
            .filter(Product.id == line.product_id, Product.business_id == order.business_id)
            .with_for_update()
            .first()
        )
        if product:
            record_stock_movement(
                db,
                product,
                line.quantity,
                "order_cancelled",
                reference=order.order_number,
                note=reason[:200],
            )

    order.status = "cancelled"
    order.cancel_reason = reason.strip()
    order.cancelled_at = datetime.now(timezone.utc)
    if order.payment_status == "pending":
        order.payment_status = "cancelled"
    elif order.payment_method == "online" and order.payment_status == "paid":
        order.payment_status = "refund_pending"

    db.commit()
    db.refresh(order)
    return order