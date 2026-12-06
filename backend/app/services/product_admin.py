from app.models.entities import Product
from app.schemas.store import AdminProductOut


def admin_product_out(p: Product) -> AdminProductOut:
    return AdminProductOut(
        id=p.id,
        name=p.name,
        description=p.description,
        category=p.category,
        bag_code=p.barcode,
        purchase_price=p.purchase_price,
        selling_price=p.selling_price,
        stock_quantity=p.stock_quantity,
        image_url=p.image_url,
        unit=p.unit,
    )