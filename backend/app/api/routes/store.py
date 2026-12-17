from decimal import Decimal

from fastapi import APIRouter, HTTPException, Query

from app.api.deps import DbSession, OptionalUser
from app.models.boutique import HomeBanner
from app.models.entities import Business, Product
from app.schemas.store import (
    CatalogProductOut,
    CheckoutRequest,
    CheckoutResponse,
    HomeBannerOut,
    PayOrderRequest,
    StoreInfoOut,
    StoreOrderOut,
)
from app.services.pricing import sale_price
from app.services.store_orders import place_order

router = APIRouter(prefix="/store", tags=["store"])

DEFAULT_BUSINESS_ID = 1


def _business(db: DbSession) -> Business:
    b = db.query(Business).filter(Business.id == DEFAULT_BUSINESS_ID).first()
    if not b:
        raise HTTPException(status_code=503, detail="Store is not configured")
    return b


@router.get("/banners", response_model=list[HomeBannerOut])
def list_banners(db: DbSession):
    return (
        db.query(HomeBanner)
        .filter(HomeBanner.business_id == DEFAULT_BUSINESS_ID, HomeBanner.is_active.is_(True))
        .order_by(HomeBanner.sort_order.asc(), HomeBanner.id.asc())
        .all()
    )


@router.get("/info", response_model=StoreInfoOut)
def store_info(db: DbSession):
    b = _business(db)
    return StoreInfoOut(
        name=b.name,
        tagline=b.tagline,
        phone=b.phone,
        email=b.email,
        address=b.address,
        city=b.city,
        instagram=b.instagram,
    )


@router.get("/products", response_model=list[CatalogProductOut])
def catalog_products(
    db: DbSession,
    q: str | None = Query(None),
    category: str | None = Query(None),
    min_price: Decimal | None = Query(None),
    max_price: Decimal | None = Query(None),
    sort: str = Query("newest", pattern="^(newest|price_asc|price_desc|name)$"),
):
    query = db.query(Product).filter(
        Product.business_id == DEFAULT_BUSINESS_ID,
        Product.is_published.is_(True),
    )
    if q:
        like = f"%{q}%"
        query = query.filter(
            (Product.name.ilike(like))
            | (Product.description.ilike(like))
            | (Product.barcode.ilike(like))
        )
    if category and category != "all":
        query = query.filter(Product.category == category)

    if sort == "name":
        query = query.order_by(Product.name.asc())
    elif sort not in {"price_asc", "price_desc"}:
        query = query.order_by(Product.created_at.desc())

    products = query.all()
    if min_price is not None:
        products = [p for p in products if sale_price(p.selling_price, p.discount_percent) >= min_price]
    if max_price is not None:
        products = [p for p in products if sale_price(p.selling_price, p.discount_percent) <= max_price]
    if sort == "price_asc":
        products.sort(key=lambda p: sale_price(p.selling_price, p.discount_percent))
    elif sort == "price_desc":
        products.sort(key=lambda p: sale_price(p.selling_price, p.discount_percent), reverse=True)
    return [_catalog_out(p) for p in products]


@router.get("/products/{product_id}", response_model=CatalogProductOut)
def catalog_product(product_id: int, db: DbSession):
    p = (
        db.query(Product)
        .filter(Product.id == product_id, Product.business_id == DEFAULT_BUSINESS_ID, Product.is_published.is_(True))
        .first()
    )
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return _catalog_out(p)


def _catalog_out(p: Product) -> CatalogProductOut:
    return CatalogProductOut(
        id=p.id,
        name=p.name,
        description=p.description,
        category=p.category,
        bag_code=p.barcode,
        selling_price=p.selling_price,
        discount_percent=p.discount_percent or 0,
        stock_quantity=p.stock_quantity,
        image_url=p.image_url,
        unit=p.unit,
    )


@router.post("/checkout", response_model=CheckoutResponse)
def checkout(payload: CheckoutRequest, db: DbSession, user: OptionalUser):
    try:
        order = place_order(db, DEFAULT_BUSINESS_ID, payload, user.id if user and user.role == "customer" else None)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    msg = (
        "Order placed. Pay on delivery when your bag arrives."
        if order.payment_method == "cod"
        else "Order placed. Payment received."
    )
    return CheckoutResponse(
        order_id=order.id,
        order_number=order.order_number,
        total=order.total,
        payment_status=order.payment_status,
        payment_method=order.payment_method,
        message=msg,
    )


@router.post("/pay")
def mock_online_pay(payload: PayOrderRequest, db: DbSession):
    from app.models.boutique import StoreOrder

    order = db.query(StoreOrder).filter(StoreOrder.order_number == payload.order_number).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.payment_method != "online":
        raise HTTPException(status_code=400, detail="This order is not an online payment order")
    order.payment_status = "paid"
    order.status = "confirmed"
    db.commit()
    return {"order_number": order.order_number, "payment_status": "paid"}