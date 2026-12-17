from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_PROJECT_ROOT = _BACKEND_ROOT.parent


class Settings(BaseSettings):
    app_name: str = "Sneha's Bag Boutique API"
    secret_key: str = "hisab-easy-poc-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7
    database_url: str = "sqlite:///./hisab_easy.db"
    openai_api_key: str | None = None
    openai_model: str = "gpt-4o-mini"
    openai_image_model: str = "gpt-image-1"
    openai_image_size: str = "1024x1024"
    openai_enhance_product_images: bool = True
    openai_image_edit_prompt: str | None = None
    # Comma-separated storefront origins for CORS (production split hosting)
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"
    # Product and banner photos are uploaded here so they do not stay on the server disk.
    imagekit_id: str = "gduqsaxcp"
    imagekit_url_endpoint: str | None = None
    imagekit_private_key: str | None = None

    model_config = SettingsConfigDict(
        env_file=(
            str(_PROJECT_ROOT / ".env"),
            str(_BACKEND_ROOT / ".env"),
            ".env",
        ),
        extra="ignore",
    )


settings = Settings()

_PLACEHOLDER_KEYS = frozenset({"", "sk-your-openai-key-here", "sk-your-openai-key"})


def openai_configured() -> bool:
    key = (settings.openai_api_key or "").strip()
    return bool(key and key not in _PLACEHOLDER_KEYS and len(key) > 30)