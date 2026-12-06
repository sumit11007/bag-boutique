from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.entities import Product
from app.services.bag_codes import assign_unique_bag_code


def backfill_bag_codes(session: Session) -> int:
    missing = (
        session.query(Product)
        .filter(or_(Product.barcode.is_(None), Product.barcode == ""))
        .all()
    )
    for p in missing:
        p.barcode = assign_unique_bag_code(session, p.business_id, p.id)
    if missing:
        session.commit()
    return len(missing)