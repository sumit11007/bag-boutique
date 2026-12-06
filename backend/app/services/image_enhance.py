import base64
import logging
import mimetypes
from pathlib import Path

try:
    import httpx
except ImportError:  # pragma: no cover
    httpx = None  # type: ignore

from app.core.config import openai_configured, settings

logger = logging.getLogger(__name__)

# Prompt tuned for Sneha's Bag Boutique storefront (cream / blush / maroon / gold).
BOUTIQUE_BACKGROUND_PROMPT = (
    "Edit this product photo for a premium Indian handbag boutique (Sneha's Bag Boutique). "
    "Keep the bag or accessory exactly as shown: same shape, material, color, hardware, and angle — do not redesign the product. "
    "Replace only the background with a clean, aesthetic e-commerce studio scene: "
    "soft cream and blush pink gradient backdrop, subtle warm rose-gold light, gentle shadow under the product, "
    "minimal elegant styling, no busy patterns, no clutter, no text, no logos, no people, no hands. "
    "High-end catalog photography, sharp focus on the product, natural colors, professional and inviting."
)


def _mime_for(path: Path) -> str:
    guessed, _ = mimetypes.guess_type(path.name)
    return guessed or "image/jpeg"


async def enhance_product_background(source: Path) -> tuple[Path, bool]:
    """
    Replace image background via OpenAI image edit. Overwrites source when successful.
    Returns (path_to_use, was_enhanced).
    """
    if not openai_configured() or not settings.openai_enhance_product_images:
        return source, False
    if httpx is None:
        logger.warning("httpx not installed; skipping image background enhance")
        return source, False
    if not source.is_file() or source.stat().st_size == 0:
        return source, False

    prompt = settings.openai_image_edit_prompt or BOUTIQUE_BACKGROUND_PROMPT
    mime = _mime_for(source)

    try:
        async with httpx.AsyncClient(timeout=180.0) as client:
            with source.open("rb") as f:
                files = {"image": (source.name, f, mime)}
                data = {
                    "model": settings.openai_image_model,
                    "prompt": prompt,
                    "n": "1",
                    "size": settings.openai_image_size,
                    "quality": "high",
                    "input_fidelity": "high",
                }
                res = await client.post(
                    "https://api.openai.com/v1/images/edits",
                    headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                    files=files,
                    data=data,
                )
            if res.status_code >= 400:
                logger.warning("OpenAI image edit failed (%s): %s", res.status_code, res.text[:500])
                return source, False

            body = res.json()
            items = body.get("data") or []
            if not items:
                return source, False

            item = items[0]
            out_bytes: bytes | None = None
            if item.get("b64_json"):
                out_bytes = base64.standard_b64decode(item["b64_json"])
            elif item.get("url"):
                img_res = await client.get(item["url"])
                img_res.raise_for_status()
                out_bytes = img_res.content

            if not out_bytes:
                return source, False

            out_path = source.with_suffix(".png")
            out_path.write_bytes(out_bytes)
            if out_path != source and source.exists():
                source.unlink(missing_ok=True)
            return out_path, True
    except Exception:
        logger.exception("Image background enhance failed; using original")
        return source, False