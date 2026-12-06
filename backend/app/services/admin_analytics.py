from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.boutique import OfflineSale, StoreOrder, StoreOrderItem


def _utc_day_start(dt: datetime | None = None) -> datetime:
    now = dt or datetime.now(timezone.utc)
    return now.replace(hour=0, minute=0, second=0, microsecond=0)


def _month_start() -> datetime:
    now = datetime.now(timezone.utc)
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def _order_revenue_profit(db: Session, business_id: int, since: datetime | None = None, until: datetime | None = None):
    q = db.query(StoreOrder).filter(
        StoreOrder.business_id == business_id,
        StoreOrder.status != "cancelled",
    )
    if since:
        q = q.filter(StoreOrder.created_at >= since)
    if until:
        q = q.filter(StoreOrder.created_at < until)
    orders = q.all()
    revenue = sum((o.subtotal for o in orders), Decimal(0))
    cost = sum((o.cost_total for o in orders), Decimal(0))
    if cost == 0 and orders:
        cost = _fallback_order_cost(db, [o.id for o in orders])
        revenue = sum((o.subtotal for o in orders), Decimal(0))
    return revenue, cost, revenue - cost, len(orders)


def _fallback_order_cost(db: Session, order_ids: list[int]) -> Decimal:
    if not order_ids:
        return Decimal(0)
    rows = db.query(StoreOrderItem).filter(StoreOrderItem.order_id.in_(order_ids)).all()
    return sum((r.purchase_price * r.quantity for r in rows), Decimal(0))


def _offline_totals(db: Session, business_id: int, since: datetime | None = None, until: datetime | None = None):
    q = db.query(OfflineSale).filter(OfflineSale.business_id == business_id)
    if since:
        q = q.filter(OfflineSale.created_at >= since)
    if until:
        q = q.filter(OfflineSale.created_at < until)
    rows = q.all()
    revenue = sum((r.revenue for r in rows), Decimal(0))
    cost = sum((r.cost for r in rows), Decimal(0))
    profit = sum((r.profit for r in rows), Decimal(0))
    return revenue, cost, profit, len(rows)


def build_analytics(db: Session, business_id: int) -> dict:
    today = _utc_day_start()
    tomorrow = today + timedelta(days=1)
    month = _month_start()

    on_rev, on_cost, on_profit, on_count = _order_revenue_profit(db, business_id)
    off_rev, off_cost, off_profit, off_count = _offline_totals(db, business_id)

    t_on_rev, t_on_cost, t_on_profit, t_on = _order_revenue_profit(db, business_id, today, tomorrow)
    t_off_rev, _, t_off_profit, t_off = _offline_totals(db, business_id, today, tomorrow)

    m_on_rev, m_on_cost, m_on_profit, m_on = _order_revenue_profit(db, business_id, month)
    m_off_rev, _, m_off_profit, m_off = _offline_totals(db, business_id, month)

    daily_chart = []
    for i in range(13, -1, -1):
        day = today - timedelta(days=i)
        nxt = day + timedelta(days=1)
        d_on_rev, _, d_on_profit, _ = _order_revenue_profit(db, business_id, day, nxt)
        d_off_rev, _, d_off_profit, _ = _offline_totals(db, business_id, day, nxt)
        daily_chart.append(
            {
                "date": day.strftime("%Y-%m-%d"),
                "label": day.strftime("%d %b"),
                "revenue": float(d_on_rev + d_off_rev),
                "profit": float(d_on_profit + d_off_profit),
            }
        )

    recent = _recent_records(db, business_id, limit=25)
    top = _top_products(db, business_id)

    return {
        "all_time": {
            "revenue": on_rev + off_rev,
            "cost": on_cost + off_cost,
            "profit": on_profit + off_profit,
            "online_orders": on_count,
            "offline_sales": off_count,
        },
        "today": {
            "revenue": t_on_rev + t_off_rev,
            "profit": t_on_profit + t_off_profit,
            "transactions": t_on + t_off,
        },
        "month": {
            "revenue": m_on_rev + m_off_rev,
            "profit": m_on_profit + m_off_profit,
            "transactions": m_on + m_off,
        },
        "daily_chart": daily_chart,
        "recent_records": recent,
        "top_products": top,
    }


def _recent_records(db: Session, business_id: int, limit: int) -> list[dict]:
    records: list[dict] = []
    orders = (
        db.query(StoreOrder)
        .filter(StoreOrder.business_id == business_id, StoreOrder.status != "cancelled")
        .order_by(StoreOrder.created_at.desc())
        .limit(limit)
        .all()
    )
    for o in orders:
        profit = o.subtotal - (o.cost_total or _fallback_order_cost(db, [o.id]))
        records.append(
            {
                "kind": "online",
                "id": o.id,
                "ref": o.order_number,
                "label": o.customer_name,
                "revenue": o.subtotal,
                "profit": profit,
                "created_at": o.created_at,
            }
        )
    offline = (
        db.query(OfflineSale)
        .filter(OfflineSale.business_id == business_id)
        .order_by(OfflineSale.created_at.desc())
        .limit(limit)
        .all()
    )
    for s in offline:
        records.append(
            {
                "kind": "offline",
                "id": s.id,
                "ref": f"OFF-{s.id:05d}",
                "label": s.product_name,
                "revenue": s.revenue,
                "profit": s.profit,
                "created_at": s.created_at,
            }
        )
    records.sort(key=lambda r: r["created_at"], reverse=True)
    return records[:limit]


def _top_products(db: Session, business_id: int) -> list[dict]:
    online = (
        db.query(
            StoreOrderItem.product_name,
            func.sum(StoreOrderItem.quantity).label("qty"),
            func.sum(StoreOrderItem.line_total).label("rev"),
        )
        .join(StoreOrder)
        .filter(StoreOrder.business_id == business_id, StoreOrder.status != "cancelled")
        .group_by(StoreOrderItem.product_name)
        .all()
    )
    agg: dict[str, dict] = {}
    for name, qty, rev in online:
        agg[name] = {"name": name, "quantity": int(qty or 0), "revenue": Decimal(rev or 0)}
    offline = (
        db.query(
            OfflineSale.product_name,
            func.sum(OfflineSale.quantity).label("qty"),
            func.sum(OfflineSale.revenue).label("rev"),
        )
        .filter(OfflineSale.business_id == business_id)
        .group_by(OfflineSale.product_name)
        .all()
    )
    for name, qty, rev in offline:
        if name in agg:
            agg[name]["quantity"] += int(qty or 0)
            agg[name]["revenue"] += Decimal(rev or 0)
        else:
            agg[name] = {"name": name, "quantity": int(qty or 0), "revenue": Decimal(rev or 0)}
    top = sorted(agg.values(), key=lambda x: x["revenue"], reverse=True)[:8]
    return top