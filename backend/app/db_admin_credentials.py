from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.models.entities import User

ADMIN_LOGIN = "admin"
ADMIN_PASSWORD = "admin@123"
LEGACY_ADMIN_EMAILS = ("sneha@example.com",)


def ensure_store_admin_login(session: Session) -> None:
    for legacy_email in LEGACY_ADMIN_EMAILS:
        user = (
            session.query(User)
            .filter(User.role == "admin", User.email == legacy_email)
            .first()
        )
        if user:
            user.email = ADMIN_LOGIN
            user.hashed_password = get_password_hash(ADMIN_PASSWORD)
            session.commit()
            return