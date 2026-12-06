from decimal import Decimal

from fastapi import APIRouter, HTTPException, Query

from app.api.deps import CurrentBusiness, DbSession
from app.models.entities import Customer, Payment
from app.schemas.customer import CustomerCreate, CustomerOut, PaymentCreate

router = APIRouter(prefix="/customers", tags=["customers"])


@router.get("", response_model=list[CustomerOut])
def list_customers(db: DbSession, business: CurrentBusiness, q: str | None = Query(None), owing_only: bool = False):
    query = db.query(Customer).filter(Customer.business_id == business.id)
    if q:
        like = f"%{q}%"
        query = query.filter((Customer.name.ilike(like)) | (Customer.phone.ilike(like)))
    if owing_only:
        query = query.filter(Customer.balance_due > 0)
    return query.order_by(Customer.balance_due.desc(), Customer.name).all()


@router.post("", response_model=CustomerOut, status_code=201)
def create_customer(payload: CustomerCreate, db: DbSession, business: CurrentBusiness):
    customer = Customer(business_id=business.id, **payload.model_dump())
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


@router.post("/{customer_id}/payments", response_model=CustomerOut)
def receive_payment(customer_id: int, payload: PaymentCreate, db: DbSession, business: CurrentBusiness):
    customer = db.query(Customer).filter(Customer.id == customer_id, Customer.business_id == business.id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if payload.amount > customer.balance_due:
        raise HTTPException(status_code=400, detail="Amount exceeds pending balance")
    payment = Payment(
        business_id=business.id,
        customer_id=customer.id,
        amount=payload.amount,
        method=payload.method,
        note=payload.note,
    )
    customer.total_paid += payload.amount
    customer.balance_due -= payload.amount
    db.add(payment)
    db.commit()
    db.refresh(customer)
    return customer


@router.get("/{customer_id}/payments")
def payment_history(customer_id: int, db: DbSession, business: CurrentBusiness):
    customer = db.query(Customer).filter(Customer.id == customer_id, Customer.business_id == business.id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    payments = (
        db.query(Payment).filter(Payment.customer_id == customer_id).order_by(Payment.created_at.desc()).all()
    )
    return [
        {"id": p.id, "amount": p.amount, "method": p.method, "note": p.note, "created_at": p.created_at}
        for p in payments
    ]