from fastapi import APIRouter

from app.api.routes import admin_ai, admin_store, auth, store, super_admin

api_router = APIRouter(prefix="/api")
api_router.include_router(auth.router)
api_router.include_router(store.router)
api_router.include_router(admin_store.router)
api_router.include_router(admin_ai.router)
api_router.include_router(super_admin.router)