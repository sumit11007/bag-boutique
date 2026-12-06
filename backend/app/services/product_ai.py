import base64
import json
import re
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

try:
    import httpx
except ImportError:  # pragma: no cover
    httpx = None  # type: ignore

from app.core.config import openai_configured, settings

CATEGORIES = ("handbag", "clutch", "potli", "sling")

_NAME_SKIP = re.compile(
    r"\b(buy|sell|stock|qty|quantity|handbag|clutch|potli|sling|price|cost)\b",
    re.I,
)


def _parse_bag_name(text: str) -> str | None:
    t = text.strip()
    if not t:
        return None
    for pattern in [
        r"(?:^|\b)name\s*[:\-]?\s*([a-zA-Z0-9][a-zA-Z0-9\s\-'&]{1,78}[a-zA-Z0-9])",
        r"(?:^|\b)bag\s*name\s*[:\-]?\s*([a-zA-Z0-9][a-zA-Z0-9\s\-'&]{1,78})",
        r"(?:call\s+it|called)\s+([a-zA-Z0-9][a-zA-Z0-9\s\-'&]{1,78})",
        r"[\"']([^\"']{2,80})[\"']",
    ]:
        m = re.search(pattern, t, re.I)
        if m:
            return m.group(1).strip()[:255]

    if _NAME_SKIP.search(t) or re.search(r"\b\d{3,}\b", t):
        return None
    if 2 <= len(t) <= 80:
        return t[:255]
    return None


def _parse_prices(text: str) -> dict:
    t = text.lower()
    purchase = None
    selling = None
    stock = 1

    for pattern in [
        r"(?:buy|cost|purchase)\s*(?:price|at|for)?\s*[:\-]?\s*₹?\s*(\d+(?:\.\d+)?)",
    ]:
        m = re.search(pattern, t)
        if m:
            purchase = Decimal(m.group(1))
            break

    for pattern in [
        r"(?:sell(?:ing)?|sale|mrp|price)\s*(?:price|at|for)?\s*[:\-]?\s*₹?\s*(\d+(?:\.\d+)?)",
        r"(?:for|at)\s*₹?\s*(\d+(?:\.\d+)?)",
    ]:
        m = re.search(pattern, t)
        if m:
            val = Decimal(m.group(1))
            if purchase is None or val != purchase:
                selling = val
                break

    if selling is None:
        nums = [Decimal(x) for x in re.findall(r"\b(\d{3,6})\b", t)]
        if len(nums) >= 2:
            purchase = purchase or min(nums[0], nums[1])
            selling = max(nums[0], nums[1])
        elif len(nums) == 1 and purchase is None:
            selling = nums[0]

    m = re.search(r"(?:stock|qty|quantity|pieces?)\s*[:\-]?\s*(\d+)", t)
    if m:
        stock = int(m.group(1))

    category = "handbag"
    for c in CATEGORIES:
        if c in t:
            category = c
            break

    name = _parse_bag_name(text)

    return {
        "name": name,
        "description": None,
        "category": category,
        "purchase_price": purchase,
        "selling_price": selling,
        "stock_quantity": stock,
    }


def _build_ready_draft(parsed: dict) -> dict:
    return {
        "name": parsed["name"],
        "description": parsed.get("description"),
        "category": parsed["category"],
        "purchase_price": parsed["purchase_price"],
        "selling_price": parsed["selling_price"],
        "stock_quantity": parsed["stock_quantity"],
    }


def _ask_for_name_message(photo_saved: bool) -> str:
    photo_note = (
        "Your photo is saved. "
        if photo_saved
        else ""
    )
    return (
        f"{photo_note}What is the bag name? "
        "Reply with e.g. `name Rose Gold Potli` or just the title in the next message. "
        "You can also send everything together: `name Royal Clutch buy 600 sell 1299 stock 3`."
    )


async def analyze_product_input(
    user_message: str,
    bag_code: str,
    image_path: Path | None,
    price_snapshot: dict[str, Any] | None = None,
) -> dict:
    """Return parsed draft fields and assistant reply text."""
    photo_saved = bool(image_path and image_path.is_file())

    if price_snapshot:
        name = _parse_bag_name(user_message)
        if name:
            try:
                draft = {
                    "name": name,
                    "description": price_snapshot.get("description"),
                    "category": price_snapshot.get("category") or "handbag",
                    "purchase_price": Decimal(str(price_snapshot["purchase_price"])),
                    "selling_price": Decimal(str(price_snapshot["selling_price"])),
                    "stock_quantity": int(price_snapshot.get("stock_quantity") or 1),
                }
                return {
                    "ready": True,
                    "message": (
                        f"Bag name: {name} (code {bag_code}). "
                        f"Buy {draft['purchase_price']}, sell {draft['selling_price']}, stock {draft['stock_quantity']}. "
                        "Edit the name if needed, then confirm — should I add this product?"
                    ),
                    "draft": draft,
                    "suggested_name": None,
                    "price_snapshot": None,
                }
            except (KeyError, InvalidOperation, TypeError, ValueError):
                pass
        return {
            "ready": False,
            "message": _ask_for_name_message(photo_saved),
            "draft": None,
            "suggested_name": price_snapshot.get("suggested_name"),
            "price_snapshot": price_snapshot,
        }

    if openai_configured():
        try:
            return await _openai_analyze(user_message, bag_code, image_path)
        except Exception:
            pass

    parsed = _parse_prices(user_message)
    missing = []
    if parsed["purchase_price"] is None:
        missing.append("buy price")
    if parsed["selling_price"] is None:
        missing.append("selling price")

    if missing:
        photo_note = ""
        if photo_saved:
            photo_note = (
                "Your photo is saved. Type buy and sell prices and tap Send again (no need to re-upload). "
            )
        return {
            "ready": False,
            "message": (
                f"{photo_note}I still need the {' and '.join(missing)}. "
                "Example: name Rose Potli buy 800 sell 1500 stock 2 clutch"
            ),
            "draft": None,
            "suggested_name": None,
            "price_snapshot": None,
        }

    if not parsed["name"]:
        snapshot = {
            "purchase_price": parsed["purchase_price"],
            "selling_price": parsed["selling_price"],
            "stock_quantity": parsed["stock_quantity"],
            "category": parsed["category"],
            "bag_code": bag_code,
            "description": parsed["description"],
            "suggested_name": None,
        }
        return {
            "ready": False,
            "message": _ask_for_name_message(photo_saved),
            "draft": None,
            "suggested_name": None,
            "price_snapshot": snapshot,
        }

    return {
        "ready": True,
        "message": (
            f"Bag name: {parsed['name']} (code {bag_code}). "
            f"Buy {parsed['purchase_price']}, sell {parsed['selling_price']}, stock {parsed['stock_quantity']}. "
            "Check the name below, then confirm — should I add this product?"
        ),
        "draft": _build_ready_draft(parsed),
        "suggested_name": None,
        "price_snapshot": None,
    }


async def _openai_analyze(user_message: str, bag_code: str, image_path: Path | None) -> dict:
    if httpx is None:
        raise RuntimeError("httpx not installed")
    system = (
        "You help Sneha's Bag Boutique admin add inventory. "
        "Read the user's simple message in plain English. "
        "If an image is provided, you may suggest a short product description and a suggested_name idea "
        "but do NOT use it as the final name unless the user explicitly typed a bag name in their message. "
        f"Bag code is already {bag_code} — include it in your summary but do not change it. "
        "Category must be one of: handbag, clutch, potli, sling. "
        "Respond ONLY with JSON: "
        '{"ready":bool,"message":string,"name":string|null,"suggested_name":string|null,"description":string|null,'
        '"category":string,"purchase_price":number|null,"selling_price":number|null,"stock_quantity":number}. '
        "Set name only if the user clearly gave a bag title (e.g. name X or quoted title). "
        "If buy/sell prices are missing, ready=false. "
        "If prices are complete but name is null, ready=false and message must ask what to call the bag. "
        "If ready=true, message must ask user to confirm adding the product."
    )

    user_content: list[dict] = [{"type": "text", "text": user_message or "Add this bag to the shop."}]

    if image_path and image_path.is_file():
        raw = image_path.read_bytes()
        b64 = base64.standard_b64encode(raw).decode("ascii")
        mime = "image/jpeg"
        if image_path.suffix.lower() == ".png":
            mime = "image/png"
        elif image_path.suffix.lower() == ".webp":
            mime = "image/webp"
        user_content.append(
            {
                "type": "image_url",
                "image_url": {"url": f"data:{mime};base64,{b64}"},
            }
        )

    payload = {
        "model": settings.openai_model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user_content},
        ],
        "temperature": 0.4,
        "max_tokens": 600,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        res = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {settings.openai_api_key}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        res.raise_for_status()
        body = res.json()
        text = body["choices"][0]["message"]["content"].strip()
        if text.startswith("```"):
            text = re.sub(r"^```(?:json)?\s*", "", text)
            text = re.sub(r"\s*```$", "", text)
        data = json.loads(text)

    purchase = data.get("purchase_price")
    selling = data.get("selling_price")
    try:
        has_prices = purchase is not None and selling is not None
        purchase_d = Decimal(str(purchase)) if has_prices else None
        selling_d = Decimal(str(selling)) if has_prices else None
    except (InvalidOperation, TypeError):
        has_prices = False
        purchase_d = selling_d = None

    user_name = data.get("name")
    if user_name:
        user_name = str(user_name).strip()[:255] or None
    if not user_name:
        user_name = _parse_bag_name(user_message)

    suggested = data.get("suggested_name")
    if suggested:
        suggested = str(suggested).strip()[:255] or None

    if not has_prices:
        return {
            "ready": False,
            "message": str(data.get("message") or "Please include buy and sell prices."),
            "draft": None,
            "suggested_name": suggested,
            "price_snapshot": None,
        }

    category = data.get("category") if data.get("category") in CATEGORIES else "handbag"
    stock = max(0, int(data.get("stock_quantity") or 1))
    description = data.get("description") or None

    if not user_name:
        snapshot = {
            "purchase_price": purchase_d,
            "selling_price": selling_d,
            "stock_quantity": stock,
            "category": category,
            "bag_code": bag_code,
            "description": description,
            "suggested_name": suggested,
        }
        msg = str(data.get("message") or "")
        if "name" not in msg.lower():
            msg = _ask_for_name_message(bool(image_path and image_path.is_file()))
        if suggested:
            msg += f" (Optional idea: {suggested} — you choose the final name.)"
        return {
            "ready": False,
            "message": msg,
            "draft": None,
            "suggested_name": suggested,
            "price_snapshot": snapshot,
        }

    draft = {
        "name": user_name,
        "description": description,
        "category": category,
        "purchase_price": purchase_d,
        "selling_price": selling_d,
        "stock_quantity": stock,
    }
    return {
        "ready": True,
        "message": str(
            data.get("message")
            or (
                f"Bag name: {user_name}. Check the name below, then confirm — should I add this product?"
            )
        ),
        "draft": draft,
        "suggested_name": suggested,
        "price_snapshot": None,
    }