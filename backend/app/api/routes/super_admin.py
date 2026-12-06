from fastapi import APIRouter, HTTPException

from app.api.deps import CurrentSuperAdmin, DbSession
from app.core.security import get_password_hash
from app.models.entities import Business, User
from app.schemas.auth import UserOut
from app.schemas.store import AdminCreateRequest

router = APIRouter(prefix="/super", tags=["super-admin"])


@router.get("/admins", response_model=list[UserOut])
def list_admins(db: DbSession, _user: CurrentSuperAdmin):
    admins = db.query(User).filter(User.role == "admin").order_by(User.id.desc()).all()
    result = []
    for u in admins:
        shop_name = None
        if u.business_id:
            b = db.query(Business).filter(Business.id == u.business_id).first()
            shop_name = b.name if b else None
        result.append(
            UserOut(
                id=u.id,
                name=u.name,
                email=u.email,
                role=u.role,
                phone=u.phone,
                business_id=u.business_id,
                shop_name=shop_name,
            )
        )
    return result


@router.post("/admins", response_model=UserOut, status_code=201)
def create_admin(payload: AdminCreateRequest, db: DbSession, _user: CurrentSuperAdmin):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already in use")
    business = Business(
        name=payload.shop_name,
        phone=payload.phone,
        tagline="Your Style, Your Elegance",
    )
    db.add(business)
    db.flush()
    admin = User(
        business_id=business.id,
        email=payload.email,
        name=payload.name,
        phone=payload.phone,
        role="admin",
        hashed_password=get_password_hash(payload.password),
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return UserOut(
        id=admin.id,
        name=admin.name,
        email=admin.email,
        role=admin.role,
        phone=admin.phone,
        business_id=admin.business_id,
        shop_name=business.name,
    )


@router.patch("/admins/{admin_id}/active")
def toggle_admin(admin_id: int, active: bool, db: DbSession, _user: CurrentSuperAdmin):
    admin = db.query(User).filter(User.id == admin_id, User.role == "admin").first()
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")
    admin.is_active = active
    db.commit()
    return {"id": admin.id, "is_active": admin.is_active}