from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import Base, engine
from app.db_admin_credentials import ensure_store_admin_login
from app.db_backfill import backfill_bag_codes
from app.db_migrate import migrate

import app.models.boutique  # noqa: F401 — register storefront tables
import app.models.entities  # noqa: F401

Base.metadata.create_all(bind=engine)
migrate(engine)
with Session(engine) as db:
    backfill_bag_codes(db)
    ensure_store_admin_login(db)

app = FastAPI(title="Sneha's Bag Boutique API", version="1.0.0")

_cors = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

uploads = Path(__file__).resolve().parent.parent / "uploads"
uploads.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads)), name="uploads")

app.include_router(api_router)


@app.get("/health")
def health():
    return {"status": "ok", "app": "Sneha's Bag Boutique"}