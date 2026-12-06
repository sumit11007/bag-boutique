"""Load demo shop data. Run from backend/: python seed_demo.py"""
import sys
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.core.database import SessionLocal, Base, engine
from app.core.security import get_password_hash
from app.models.entities import Business, Customer, Product, User
from app.services.inventory import record_stock_movement

Base.metadata.create_all(bind=engine)

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "demo1234"

PRODUCTS = [
    ("Parle-G Biscuit 80g", "8901234567890", 8, 10, 48, 10),
    ("Maggi Noodles 70g", "8901491101836", 11, 14, 120, 20),
    ("Coca Cola 600ml", "8901044719437", 28, 40, 36, 8),
    ("Notebook A4 200 pages", None, 45, 65, 25, 5),
    ("Blue Ball Pen", None, 5, 10, 200, 30),
    ("Stapler Small", None, 85, 120, 12, 3),
    ("Umbrella", None, 250, 399, 8, 2),
    ("Phone Cover Universal", "SKU-PH-COV", 120, 199, 15, 4),
]


def main():
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == DEMO_EMAIL).first()
        if existing:
            print("Demo shop already exists. Login:", DEMO_EMAIL, "/", DEMO_PASSWORD)
            return

        business = Business(
            name="Sharma Stationery & Gifts",
            phone="9876543210",
            address="Main Market, Lucknow",
        )
        db.add(business)
        db.flush()
        user = User(
            business_id=business.id,
            email=DEMO_EMAIL,
            name="Ravi Sharma",
            hashed_password=get_password_hash(DEMO_PASSWORD),
        )
        db.add(user)

        for name, barcode, buy, sell, stock, low in PRODUCTS:
            p = Product(
                business_id=business.id,
                name=name,
                barcode=barcode,
                purchase_price=Decimal(buy),
                selling_price=Decimal(sell),
                stock_quantity=0,
                low_stock_limit=low,
            )
            db.add(p)
            db.flush()
            record_stock_movement(db, p, stock, "opening", reference="DEMO", note="Demo seed stock")

        customers = [
            ("Rahul Verma", "9988776655", Decimal("8500"), Decimal("6000")),
            ("Priya Singh", "9123456780", Decimal("3200"), Decimal("3200")),
            ("Amit Kumar", "9012345678", Decimal("5400"), Decimal("4000")),
        ]
        for name, phone, purchases, paid in customers:
            db.add(
                Customer(
                    business_id=business.id,
                    name=name,
                    phone=phone,
                    total_purchases=purchases,
                    total_paid=paid,
                    balance_due=purchases - paid,
                )
            )

        db.commit()
        print("Demo shop created.")
        print("  Email:", DEMO_EMAIL)
        print("  Password:", DEMO_PASSWORD)
    finally:
        db.close()


if __name__ == "__main__":
    main()