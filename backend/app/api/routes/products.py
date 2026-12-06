from fastapi import APIRouter, HTTPException, Query

from app.api.deps import CurrentBusiness, DbSession
from app.models.entities import Product, StockMovement
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate, StockAdjust
from app.services.inventory import product_to_out, record_stock_movement

router = APIRouter(prefix="/products", tags=["products"])


@router.get("", response_model=list[ProductOut])
def list_products(
    db: DbSession,
    business: CurrentBusiness,
    q: str | None = Query(None),
    low_stock_only: bool = False,
):
    query = db.query(Product).filter(Product.business_id == business.id)
    if q:
        like = f"%{q}%"
        query = query.filter((Product.name.ilike(like)) | (Product.barcode.ilike(like)))
    if low_stock_only:
        query = query.filter(Product.stock_quantity <= Product.low_stock_limit)
    products = query.order_by(Product.name).all()
    return [ProductOut(**product_to_out(db, p)) for p in products]


@router.post("", response_model=ProductOut, status_code=201)
def create_product(payload: ProductCreate, db: DbSession, business: CurrentBusiness):
    product = Product(business_id=business.id, **payload.model_dump())
    db.add(product)
    db.flush()
    if payload.stock_quantity > 0:
        record_stock_movement(
            db, product, payload.stock_quantity, "opening", reference="NEW", note="Opening stock"
        )
    db.commit()
    db.refresh(product)
    return ProductOut(**product_to_out(db, product))


@router.put("/{product_id}", response_model=ProductOut)
def update_product(product_id: int, payload: ProductUpdate, db: DbSession, business: CurrentBusiness):
    product = db.query(Product).filter(Product.id == product_id, Product.business_id == business.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return ProductOut(**product_to_out(db, product))


@router.post("/{product_id}/stock", response_model=ProductOut)
def adjust_stock(product_id: int, payload: StockAdjust, db: DbSession, business: CurrentBusiness):
    product = db.query(Product).filter(Product.id == product_id, Product.business_id == business.id).with_for_update().first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    try:
        record_stock_movement(db, product, payload.quantity_delta, payload.movement_type, note=payload.note)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    db.commit()
    db.refresh(product)
    return ProductOut(**product_to_out(db, product))


@router.get("/{product_id}/movements")
def stock_history(product_id: int, db: DbSession, business: CurrentBusiness):
    product = db.query(Product).filter(Product.id == product_id, Product.business_id == business.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    rows = (
        db.query(StockMovement)
        .filter(StockMovement.product_id == product_id)
        .order_by(StockMovement.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": r.id,
            "quantity_delta": r.quantity_delta,
            "movement_type": r.movement_type,
            "reference": r.reference,
            "note": r.note,
            "created_at": r.created_at,
        }
        for r in rows
    ]