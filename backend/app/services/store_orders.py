from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.boutique import StoreOrder, StoreOrderItem
from app.models.entities import Product
from app.schemas.store import CheckoutRequest
from app.services.pricing import sale_price


SHIPPING_FEE = Decimal("99.00")


def next_order_number(db: Session) -> str:
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    prefix = f"SB-{today}-"
    count = db.query(StoreOrder).filter(StoreOrder.order_number.like(f"{prefix}%")).count()
    return f"{prefix}{count + 1:04d}"


def place_order(
    db: Session,
    business_id: int,
    payload: CheckoutRequest,
    user_id: int | None,
) -> StoreOrder:
    subtotal = Decimal("0")
    cost_total = Decimal("0")
    lines: list[tuple[Product, int, Decimal, Decimal]] = []

    for line in payload.items:
        product = (
            db.query(Product)
            .filter(
                Product.id == line.product_id,
                Product.business_id == business_id,
                Product.is_published.is_(True),
            )
            .with_for_update()
            .first()
        )
        if not product:
            raise ValueError(f"Product {line.product_id} is unavailable")
        if product.stock_quantity < line.quantity:
            raise ValueError(f"Only {product.stock_quantity} left for {product.name}")
        unit = sale_price(product.selling_price, product.discount_percent)
        line_total = unit * line.quantity
        subtotal += line_total
        cost_total += product.purchase_price * line.quantity
        lines.append((product, line.quantity, unit, line_total))

    total = subtotal + SHIPPING_FEE
    payment_status = "paid" if payload.payment_method == "online" else "pending"

    order = StoreOrder(
        business_id=business_id,
        user_id=user_id,
        order_number=next_order_number(db),
        customer_name=payload.customer_name,
        customer_email=str(payload.customer_email) if payload.customer_email else None,
        customer_phone=payload.customer_phone,
        address_line=payload.address_line,
        city=payload.city,
        state=payload.state,
        pincode=payload.pincode,
        subtotal=subtotal,
        shipping_fee=SHIPPING_FEE,
        total=total,
        cost_total=cost_total,
        payment_method=payload.payment_method,
        payment_status=payment_status,
        status="placed",
        notes=payload.notes,
    )
    db.add(order)
    db.flush()

    for product, qty, unit, line_total in lines:
        db.add(
            StoreOrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name,
                quantity=qty,
                unit_price=unit,
                purchase_price=product.purchase_price,
                line_total=line_total,
            )
        )
        product.stock_quantity -= qty

    db.commit()
    db.refresh(order)
    return order