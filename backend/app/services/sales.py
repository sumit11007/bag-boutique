from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.entities import Customer, Product, Sale, SaleItem
from app.schemas.sale import SaleCreate
from app.services.inventory import record_stock_movement


def next_invoice_number(db: Session, business_id: int) -> str:
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    prefix = f"HE-{today}-"
    count = db.query(Sale).filter(Sale.business_id == business_id, Sale.invoice_number.like(f"{prefix}%")).count()
    return f"{prefix}{count + 1:04d}"


def create_sale(db: Session, business_id: int, payload: SaleCreate) -> Sale:
    subtotal = Decimal("0")
    cost_total = Decimal("0")
    line_data: list[tuple[Product, int, Decimal]] = []

    for line in payload.items:
        product = (
            db.query(Product)
            .filter(Product.id == line.product_id, Product.business_id == business_id)
            .with_for_update()
            .first()
        )
        if not product:
            raise ValueError(f"Product {line.product_id} not found")
        if product.stock_quantity < line.quantity:
            raise ValueError(f"Not enough stock for {product.name}")
        line_total = product.selling_price * line.quantity
        subtotal += line_total
        cost_total += product.purchase_price * line.quantity
        line_data.append((product, line.quantity, line_total))

    discount = payload.discount or Decimal("0")
    total = max(subtotal - discount, Decimal("0"))
    paid = (payload.amount_cash or Decimal("0")) + (payload.amount_upi or Decimal("0")) + (
        payload.amount_credit or Decimal("0")
    )
    if paid != total:
        raise ValueError(f"Payment split must equal bill total (INR {total})")

    customer: Customer | None = None
    if payload.customer_id:
        customer = (
            db.query(Customer)
            .filter(Customer.id == payload.customer_id, Customer.business_id == business_id)
            .first()
        )
        if not customer:
            raise ValueError("Customer not found")

    if payload.amount_credit > 0 and not customer:
        raise ValueError("Select a customer for credit sales")

    modes = []
    if payload.amount_cash > 0:
        modes.append("cash")
    if payload.amount_upi > 0:
        modes.append("upi")
    if payload.amount_credit > 0:
        modes.append("credit")
    payment_mode = modes[0] if len(modes) == 1 else "mixed"

    sale = Sale(
        business_id=business_id,
        customer_id=customer.id if customer else None,
        invoice_number=next_invoice_number(db, business_id),
        subtotal=subtotal,
        discount=discount,
        total=total,
        amount_cash=payload.amount_cash or Decimal("0"),
        amount_upi=payload.amount_upi or Decimal("0"),
        amount_credit=payload.amount_credit or Decimal("0"),
        cost_total=cost_total,
        payment_mode=payment_mode,
        notes=payload.notes,
    )
    db.add(sale)
    db.flush()

    for product, qty, line_total in line_data:
        db.add(
            SaleItem(
                sale_id=sale.id,
                product_id=product.id,
                product_name=product.name,
                quantity=qty,
                unit_price=product.selling_price,
                purchase_price=product.purchase_price,
                line_total=line_total,
            )
        )
        record_stock_movement(
            db,
            product,
            -qty,
            "sale",
            reference=sale.invoice_number,
            note="Sale",
        )

    if customer:
        customer.total_purchases += total
        customer.total_paid += (payload.amount_cash or Decimal("0")) + (payload.amount_upi or Decimal("0"))
        customer.balance_due += payload.amount_credit or Decimal("0")

    db.commit()
    db.refresh(sale)
    return sale