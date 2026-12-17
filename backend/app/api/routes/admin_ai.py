import json
import shutil
import uuid
from decimal import Decimal
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse

from app.api.deps import AdminBusiness, CurrentAdmin, DbSession
from app.services.product_admin import admin_product_out
from app.models.entities import Product
from app.schemas.store import (
    AdminProductOut,
    AiPriceSnapshot,
    ProductAiConfirm,
    ProductAiDraft,
    ProductAiPrepareOut,
)
from app.services.bag_codes import assign_unique_bag_code, ensure_product_bag_code
from app.services.image_enhance import enhance_product_background
from app.services.imagekit import ImageKitError, ImageKitNotConfigured, store_image
from app.core.config import openai_configured, settings
from app.services.product_ai import analyze_product_input

router = APIRouter(prefix="/admin/ai-assistant", tags=["admin-ai"])

TEMP_DIR = Path(__file__).resolve().parents[2] / "uploads" / "temp"


def _save_temp_image(file: UploadFile) -> tuple[str, Path]:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file")
    ext = Path(file.filename or "photo.jpg").suffix or ".jpg"
    token = uuid.uuid4().hex
    TEMP_DIR.mkdir(parents=True, exist_ok=True)
    dest = TEMP_DIR / f"{token}{ext}"
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return token, dest


def _resolve_temp_image(token: str) -> tuple[str, Path] | None:
    if not token.isalnum():
        return None
    matches = list(TEMP_DIR.glob(f"{token}.*"))
    if not matches:
        return None
    return token, matches[0]


def _commit_temp_image(token: str) -> str | None:
    matches = list(TEMP_DIR.glob(f"{token}.*"))
    if not matches:
        return None
    src = matches[0]
    try:
        return store_image(src, "products", max_width=1200)
    except ImageKitNotConfigured as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ImageKitError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/status")
def ai_assistant_status(_admin: CurrentAdmin):
    return {
        "openai_configured": openai_configured(),
        "image_enhance_enabled": openai_configured() and settings.openai_enhance_product_images,
    }


@router.post("/prepare", response_model=ProductAiPrepareOut)
async def prepare_product(
    db: DbSession,
    business: AdminBusiness,
    _admin: CurrentAdmin,
    message: str = Form(default=""),
    image: UploadFile | None = File(default=None),
    reuse_temp_image_token: str | None = Form(default=None),
    price_snapshot_json: str | None = Form(default=None),
):
    snapshot_data: dict | None = None
    if price_snapshot_json and price_snapshot_json.strip():
        try:
            snapshot_data = json.loads(price_snapshot_json)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid price snapshot") from None

    if snapshot_data and snapshot_data.get("bag_code"):
        bag_code = str(snapshot_data["bag_code"])
    else:
        bag_code = assign_unique_bag_code(db, business.id)

    temp_token: str | None = None
    image_path: Path | None = None

    image_enhanced = False
    if image and image.filename:
        temp_token, image_path = _save_temp_image(image)
        image_path, image_enhanced = await enhance_product_background(image_path)
    elif reuse_temp_image_token:
        resolved = _resolve_temp_image(reuse_temp_image_token.strip())
        if resolved:
            temp_token, image_path = resolved
    elif snapshot_data and snapshot_data.get("temp_image_token"):
        resolved = _resolve_temp_image(str(snapshot_data["temp_image_token"]).strip())
        if resolved:
            temp_token, image_path = resolved

    if snapshot_data is not None and temp_token:
        snapshot_data["temp_image_token"] = temp_token
        snapshot_data["bag_code"] = bag_code

    result = await analyze_product_input(message, bag_code, image_path, price_snapshot=snapshot_data)
    if image_enhanced:
        extra = " I applied a clean boutique studio background to your photo."
        result["message"] = (result.get("message") or "") + extra
    elif image_path and not openai_configured():
        hint = (
            " Background edit and smart naming need a real OPENAI_API_KEY in the project .env file "
            "(save the file and restart the API)."
        )
        result["message"] = (result.get("message") or "") + hint

    draft_out = None
    if result.get("ready") and result.get("draft"):
        d = result["draft"]
        draft_out = ProductAiDraft(
            name=d["name"],
            description=d.get("description"),
            category=d["category"],
            purchase_price=d["purchase_price"],
            selling_price=d["selling_price"],
            stock_quantity=d["stock_quantity"],
            bag_code=bag_code,
            temp_image_token=temp_token,
        )
    snap_out: AiPriceSnapshot | None = None
    ps = result.get("price_snapshot")
    if ps and not draft_out:
        if temp_token:
            ps = {**ps, "temp_image_token": temp_token, "bag_code": bag_code}
        snap_out = AiPriceSnapshot(
            purchase_price=ps["purchase_price"],
            selling_price=ps["selling_price"],
            stock_quantity=int(ps.get("stock_quantity") or 1),
            category=ps.get("category") or "handbag",
            bag_code=ps.get("bag_code") or bag_code,
            description=ps.get("description"),
            temp_image_token=ps.get("temp_image_token") or temp_token,
        )

    return ProductAiPrepareOut(
        message=result.get("message", ""),
        awaiting_confirmation=draft_out is not None,
        draft=draft_out,
        temp_image_token=temp_token,
        image_enhanced=image_enhanced,
        suggested_name=result.get("suggested_name"),
        price_snapshot=snap_out,
    )


@router.get("/preview/{token}")
def preview_temp_image(token: str, _admin: CurrentAdmin):
    if not token.isalnum():
        raise HTTPException(status_code=400, detail="Invalid token")
    matches = list(TEMP_DIR.glob(f"{token}.*"))
    if not matches:
        raise HTTPException(status_code=404, detail="Image not found")
    path = matches[0]
    return FileResponse(path, media_type="image/png" if path.suffix.lower() == ".png" else None)


@router.post("/confirm", response_model=AdminProductOut, status_code=201)
def confirm_product(payload: ProductAiConfirm, db: DbSession, business: AdminBusiness, _admin: CurrentAdmin):
    d = payload.draft
    existing = (
        db.query(Product)
        .filter(Product.business_id == business.id, Product.barcode == d.bag_code)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Bag code already used — please prepare again")

    image_url = None
    if d.temp_image_token:
        image_url = _commit_temp_image(d.temp_image_token)

    p = Product(
        business_id=business.id,
        name=d.name,
        description=d.description,
        category=d.category,
        purchase_price=Decimal(d.purchase_price),
        selling_price=Decimal(d.selling_price),
        stock_quantity=d.stock_quantity,
        barcode=d.bag_code,
        image_url=image_url,
        is_published=True,
    )
    db.add(p)
    ensure_product_bag_code(db, p)
    db.commit()
    db.refresh(p)
    return admin_product_out(p)


@router.post("/cancel")
def cancel_prepare(
    _admin: CurrentAdmin,
    temp_image_token: str | None = Form(default=None),
):
    if temp_image_token:
        for path in TEMP_DIR.glob(f"{temp_image_token}.*"):
            path.unlink(missing_ok=True)
    return {"ok": True}