from fastapi import APIRouter, HTTPException, Query

from app.api.deps import CurrentBusiness, DbSession
from app.models.entities import Customer, Sale
from app.schemas.sale import SaleCreate, SaleOut
from app.services.sales import create_sale

router = APIRouter(prefix="/sales", tags=["sales"])


def sale_to_out(sale: Sale, db: DbSession) -> SaleOut:
    customer_name = None
    if sale.customer_id:
        c = db.query(Customer).filter(Customer.id == sale.customer_id).first()
        customer_name = c.name if c else None
    return SaleOut(
        id=sale.id,
        invoice_number=sale.invoice_number,
        customer_id=sale.customer_id,
        customer_name=customer_name,
        subtotal=sale.subtotal,
        discount=sale.discount,
        total=sale.total,
        amount_cash=sale.amount_cash,
        amount_upi=sale.amount_upi,
        amount_credit=sale.amount_credit,
        payment_mode=sale.payment_mode,
        created_at=sale.created_at,
        items=sale.items,
    )


@router.post("", response_model=SaleOut, status_code=201)
def create_sale_endpoint(payload: SaleCreate, db: DbSession, business: CurrentBusiness):
    try:
        sale = create_sale(db, business.id, payload)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return sale_to_out(sale, db)


@router.get("", response_model=list[SaleOut])
def list_sales(db: DbSession, business: CurrentBusiness, limit: int = Query(50, le=100)):
    sales = (
        db.query(Sale)
        .filter(Sale.business_id == business.id)
        .order_by(Sale.created_at.desc())
        .limit(limit)
        .all()
    )
    return [sale_to_out(s, db) for s in sales]


@router.get("/{sale_id}", response_model=SaleOut)
def get_sale(sale_id: int, db: DbSession, business: CurrentBusiness):
    sale = db.query(Sale).filter(Sale.id == sale_id, Sale.business_id == business.id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale_to_out(sale, db)