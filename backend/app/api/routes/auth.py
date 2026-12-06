from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentAdmin, CurrentUser, DbSession
from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.entities import Business, User
from app.schemas.auth import ChangePasswordRequest, LoginRequest, TokenResponse, UserOut
from app.schemas.store import CustomerRegisterRequest

router = APIRouter(prefix="/auth", tags=["auth"])


def user_out(db: DbSession, user: User) -> UserOut:
    shop_name = None
    if user.business_id:
        shop = db.query(Business).filter(Business.id == user.business_id).first()
        shop_name = shop.name if shop else None
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        phone=user.phone,
        business_id=user.business_id,
        shop_name=shop_name,
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: DbSession):
    user = db.query(User).filter(User.email == payload.email, User.is_active.is_(True)).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(user.id, {"role": user.role, "business_id": user.business_id})
    return TokenResponse(access_token=token)


@router.post("/register/customer", response_model=TokenResponse, status_code=201)
def register_customer(payload: CustomerRegisterRequest, db: DbSession):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        business_id=None,
        email=payload.email,
        name=payload.name,
        phone=payload.phone,
        role="customer",
        hashed_password=get_password_hash(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, {"role": user.role, "business_id": user.business_id})
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser, db: DbSession):
    return user_out(db, user)


@router.post("/change-password")
def change_password(payload: ChangePasswordRequest, db: DbSession, user: CurrentAdmin):
    if not verify_password(payload.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="Choose a different new password")
    user.hashed_password = get_password_hash(payload.new_password)
    db.commit()
    return {"ok": True}