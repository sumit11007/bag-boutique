import secrets
import string

from sqlalchemy.orm import Session

from app.models.entities import Product

_ALPHABET = string.ascii_uppercase + string.digits


def generate_bag_code() -> str:
    chunk = "".join(secrets.choice(_ALPHABET) for _ in range(6))
    return f"SBB-{chunk}"


def assign_unique_bag_code(db: Session, business_id: int, exclude_product_id: int | None = None) -> str:
    for _ in range(40):
        code = generate_bag_code()
        q = db.query(Product).filter(Product.business_id == business_id, Product.barcode == code)
        if exclude_product_id:
            q = q.filter(Product.id != exclude_product_id)
        if not q.first():
            return code
    raise RuntimeError("Could not generate unique bag code")


def ensure_product_bag_code(db: Session, product: Product) -> None:
    if product.barcode:
        return
    product.barcode = assign_unique_bag_code(db, product.business_id, product.id or None)