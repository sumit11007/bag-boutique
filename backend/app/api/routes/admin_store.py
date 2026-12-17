import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Query, UploadFile

from app.api.deps import AdminBusiness, CurrentAdmin, DbSession
from app.models.boutique import HomeBanner, StoreOrder, StoreOrderItem
from app.models.entities import Product
from decimal import Decimal

from app.schemas.store import (
    AdminProductCreate,
    AdminProductOut,
    AdminProductUpdate,
    HomeBannerCreate,
    HomeBannerOut,
    HomeBannerUpdate,
    OfflineSaleOut,
    CancelOrderRequest,
    OfflineSaleRequest,
    StoreOrderOut,
)
from app.services.order_cancel import cancel_delivery_order
from app.services.admin_analytics import build_analytics
from app.services.bag_codes import ensure_product_bag_code
from app.services.image_enhance import enhance_product_background
from app.services.imagekit import ImageKitError, ImageKitNotConfigured, store_image
from app.services.offline_sale import list_offline_sales, record_offline_sale, undo_offline_sale
from app.services.product_admin import admin_product_out

router = APIRouter(prefix="/admin", tags=["admin"])
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "products"
BANNER_UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "banners"


def _jsonify_analytics(data: dict) -> dict:
    def conv(v):
        if isinstance(v, Decimal):
            return str(v.quantize(Decimal("0.01")))
        if isinstance(v, dict):
            return {k: conv(x) for k, x in v.items()}
        if isinstance(v, list):
            return [conv(x) for x in v]
        if hasattr(v, "isoformat"):
            return v.isoformat()
        return v

    return conv(data)


@router.get("/products", response_model=list[AdminProductOut])
def admin_list_products(db: DbSession, business: AdminBusiness):
    products = (
        db.query(Product)
        .filter(Product.business_id == business.id, Product.is_archived.is_(False))
        .order_by(Product.id.desc())
        .all()
    )
    return [admin_product_out(p) for p in products]


@router.post("/products", response_model=AdminProductOut, status_code=201)
def create_product(payload: AdminProductCreate, db: DbSession, business: AdminBusiness):
    p = Product(business_id=business.id, **payload.model_dump())
    db.add(p)
    db.flush()
    ensure_product_bag_code(db, p)
    db.commit()
    db.refresh(p)
    return admin_product_out(p)


@router.put("/products/{product_id}", response_model=AdminProductOut)
def update_product(product_id: int, payload: AdminProductUpdate, db: DbSession, business: AdminBusiness):
    p = db.query(Product).filter(Product.id == product_id, Product.business_id == business.id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return admin_product_out(p)


@router.delete("/products/{product_id}")
def archive_product(product_id: int, db: DbSession, business: AdminBusiness, _admin: CurrentAdmin):
    p = (
        db.query(Product)
        .filter(Product.id == product_id, Product.business_id == business.id, Product.is_archived.is_(False))
        .first()
    )
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    p.is_archived = True
    p.is_published = False
    db.query(HomeBanner).filter(HomeBanner.business_id == business.id, HomeBanner.product_id == p.id).update(
        {HomeBanner.product_id: None}
    )
    db.commit()
    return {"id": product_id, "removed": True}


@router.get("/products/{product_id}/offline-sales", response_model=list[OfflineSaleOut])
def product_offline_sales(product_id: int, db: DbSession, business: AdminBusiness, _admin: CurrentAdmin):
    product = db.query(Product).filter(Product.id == product_id, Product.business_id == business.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return list_offline_sales(db, business.id, product_id)


@router.post("/products/{product_id}/offline-sales/{sale_id}/undo")
def undo_product_offline_sale(
    product_id: int,
    sale_id: int,
    db: DbSession,
    business: AdminBusiness,
    _admin: CurrentAdmin,
):
    try:
        return undo_offline_sale(db, business.id, product_id, sale_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.post("/products/{product_id}/offline-sale", response_model=OfflineSaleOut, status_code=201)
def offline_sale(
    product_id: int,
    payload: OfflineSaleRequest,
    db: DbSession,
    business: AdminBusiness,
    _admin: CurrentAdmin,
):
    try:
        return record_offline_sale(
            db,
            business.id,
            product_id,
            payload.quantity,
            payload.selling_price,
            payload.payment_method,
            payload.note,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.get("/analytics")
def admin_analytics(db: DbSession, business: AdminBusiness, _admin: CurrentAdmin):
    return _jsonify_analytics(build_analytics(db, business.id))


@router.post("/products/{product_id}/image", response_model=AdminProductOut)
async def upload_product_image(
    product_id: int,
    db: DbSession,
    business: AdminBusiness,
    file: UploadFile = File(...),
):
    p = db.query(Product).filter(Product.id == product_id, Product.business_id == business.id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file")
    ext = Path(file.filename or "img.jpg").suffix or ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    dest = UPLOAD_DIR / filename
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    dest, _enhanced = await enhance_product_background(dest)
    try:
        p.image_url = store_image(dest, "products", max_width=1200)
    except ImageKitNotConfigured as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ImageKitError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    db.commit()
    db.refresh(p)
    return admin_product_out(p)


@router.get("/orders", response_model=list[StoreOrderOut])
def admin_orders(db: DbSession, business: AdminBusiness):
    orders = (
        db.query(StoreOrder)
        .filter(StoreOrder.business_id == business.id)
        .order_by(StoreOrder.created_at.desc())
        .limit(100)
        .all()
    )
    return orders


@router.patch("/orders/{order_id}/status")
def update_order_status(order_id: int, db: DbSession, business: AdminBusiness, status_value: str = Query(...)):
    order = db.query(StoreOrder).filter(StoreOrder.id == order_id, StoreOrder.business_id == business.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    allowed = {"placed", "confirmed", "shipped", "delivered"}
    if status_value not in allowed:
        raise HTTPException(status_code=400, detail="Invalid status")
    if order.status == "cancelled":
        raise HTTPException(status_code=400, detail="Cancelled order cannot be updated")
    order.status = status_value
    db.commit()
    return {"id": order.id, "status": order.status}


@router.post("/orders/{order_id}/cancel", response_model=StoreOrderOut)
def cancel_order(
    order_id: int,
    payload: CancelOrderRequest,
    db: DbSession,
    business: AdminBusiness,
    _admin: CurrentAdmin,
):
    order = db.query(StoreOrder).filter(StoreOrder.id == order_id, StoreOrder.business_id == business.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    try:
        return cancel_delivery_order(db, order, payload.reason)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.get("/summary")
def admin_summary(db: DbSession, business: AdminBusiness, _admin: CurrentAdmin):
    product_count = db.query(Product).filter(Product.business_id == business.id).count()
    order_count = db.query(StoreOrder).filter(StoreOrder.business_id == business.id).count()
    banner_count = db.query(HomeBanner).filter(HomeBanner.business_id == business.id).count()
    return {"products": product_count, "orders": order_count, "banners": banner_count, "shop": business.name}


@router.get("/banners", response_model=list[HomeBannerOut])
def admin_list_banners(db: DbSession, business: AdminBusiness):
    return (
        db.query(HomeBanner)
        .filter(HomeBanner.business_id == business.id)
        .order_by(HomeBanner.sort_order.asc(), HomeBanner.id.asc())
        .all()
    )


@router.post("/banners", response_model=HomeBannerOut, status_code=201)
def create_banner(payload: HomeBannerCreate, db: DbSession, business: AdminBusiness):
    banner = HomeBanner(business_id=business.id, **payload.model_dump())
    db.add(banner)
    db.commit()
    db.refresh(banner)
    return banner


@router.put("/banners/{banner_id}", response_model=HomeBannerOut)
def update_banner(banner_id: int, payload: HomeBannerUpdate, db: DbSession, business: AdminBusiness):
    banner = db.query(HomeBanner).filter(HomeBanner.id == banner_id, HomeBanner.business_id == business.id).first()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(banner, k, v)
    db.commit()
    db.refresh(banner)
    return banner


@router.delete("/banners/{banner_id}")
def delete_banner(banner_id: int, db: DbSession, business: AdminBusiness):
    banner = db.query(HomeBanner).filter(HomeBanner.id == banner_id, HomeBanner.business_id == business.id).first()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    db.delete(banner)
    db.commit()
    return {"deleted": banner_id}


@router.post("/banners/{banner_id}/image", response_model=HomeBannerOut)
async def upload_banner_image(
    banner_id: int,
    db: DbSession,
    business: AdminBusiness,
    file: UploadFile = File(...),
):
    banner = db.query(HomeBanner).filter(HomeBanner.id == banner_id, HomeBanner.business_id == business.id).first()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file")
    ext = Path(file.filename or "banner.jpg").suffix or ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"
    BANNER_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    dest = BANNER_UPLOAD_DIR / filename
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    try:
        banner.image_url = store_image(dest, "banners", max_width=1600)
    except ImageKitNotConfigured as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ImageKitError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    db.commit()
    db.refresh(banner)
    return banner