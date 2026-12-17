"""Lightweight SQLite column migrations for existing databases."""
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def migrate(engine: Engine) -> None:
    if not engine.url.drivername.startswith("sqlite"):
        return
    insp = inspect(engine)
    if "store_order_items" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("store_order_items")}
        if "purchase_price" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE store_order_items ADD COLUMN purchase_price NUMERIC(12,2) DEFAULT 0"))
    if "store_orders" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("store_orders")}
        if "cost_total" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE store_orders ADD COLUMN cost_total NUMERIC(14,2) DEFAULT 0"))
    if "store_orders" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("store_orders")}
        if "cancel_reason" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE store_orders ADD COLUMN cancel_reason TEXT"))
        if "cancelled_at" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE store_orders ADD COLUMN cancelled_at DATETIME"))
    if "products" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("products")}
        if "is_archived" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE products ADD COLUMN is_archived BOOLEAN DEFAULT 0"))
                conn.execute(text("UPDATE products SET is_archived = 0 WHERE is_archived IS NULL"))
        if "discount_percent" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE products ADD COLUMN discount_percent INTEGER DEFAULT 0"))
                conn.execute(text("UPDATE products SET discount_percent = 0 WHERE discount_percent IS NULL"))