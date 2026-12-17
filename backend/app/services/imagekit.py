"""Upload product and banner photos to ImageKit, then drop the local copy."""

import base64
import logging
import mimetypes
from pathlib import Path

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload"


class ImageKitNotConfigured(Exception):
    pass


class ImageKitError(Exception):
    pass


def imagekit_endpoint() -> str:
    custom = (settings.imagekit_url_endpoint or "").strip().rstrip("/")
    if custom:
        return custom
    imagekit_id = (settings.imagekit_id or "").strip().strip("/")
    if not imagekit_id:
        raise ImageKitNotConfigured("ImageKit id is missing. Set IMAGEKIT_ID in .env")
    return f"https://ik.imagekit.io/{imagekit_id}"


def store_image(path: Path, folder: str, *, max_width: int = 1200) -> str:
    """Upload a local file and delete it after ImageKit accepts it."""
    private_key = (settings.imagekit_private_key or "").strip()
    if not private_key:
        raise ImageKitNotConfigured(
            "ImageKit private key is missing. Add IMAGEKIT_PRIVATE_KEY to .env "
            "(ImageKit dashboard → Developer options)."
        )
    if not path.is_file() or path.stat().st_size == 0:
        raise ImageKitError("Image file is empty")

    imagekit_endpoint()
    folder_name = folder.strip().strip("/")
    mime, _ = mimetypes.guess_type(path.name)
    token = base64.b64encode(f"{private_key}:".encode()).decode()

    try:
        with httpx.Client(timeout=60.0) as client:
            response = client.post(
                UPLOAD_URL,
                headers={"Authorization": f"Basic {token}"},
                files={"file": (path.name, path.read_bytes(), mime or "application/octet-stream")},
                data={
                    "fileName": path.name,
                    "folder": f"/{folder_name}",
                    "useUniqueFileName": "false",
                },
            )
    except httpx.HTTPError as exc:
        logger.exception("ImageKit upload failed")
        raise ImageKitError("Could not reach ImageKit") from exc

    if response.status_code >= 400:
        detail = response.text[:300]
        logger.warning("ImageKit upload rejected (%s): %s", response.status_code, detail)
        if response.status_code in {401, 403}:
            raise ImageKitError("ImageKit rejected the private key. Check IMAGEKIT_PRIVATE_KEY in .env")
        raise ImageKitError("ImageKit could not store this image")

    url = (response.json() or {}).get("url")
    if not isinstance(url, str) or not url.startswith("https://"):
        raise ImageKitError("ImageKit did not return an image link")

    path.unlink(missing_ok=True)
    joiner = "&" if "?" in url else "?"
    return f"{url}{joiner}tr=w-{max_width},f-auto,q-80"
