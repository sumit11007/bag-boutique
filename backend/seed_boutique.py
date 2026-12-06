"""Fresh boutique seed — run: PYTHONPATH=. python3 seed_boutique.py"""
import sys
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sqlalchemy import text

from app.core.database import Base, SessionLocal, engine
from app.core.security import get_password_hash
from app.models import boutique  # noqa: F401
from app.models.boutique import HomeBanner
from app.models.entities import Business, Product, User

DB_PATH = Path(__file__).resolve().parent / "hisab_easy.db"

SAMPLE_PRODUCTS = [
    (
        "Rose Quilted Handbag",
        "handbag",
        "Soft rose quilted leather handbag with gold hardware and pearl charm. Perfect for parties and gifting.",
        899,
        1499,
        12,
    ),
    (
        "Pearl White Party Clutch",
        "clutch",
        "Elegant white quilted clutch with gold chain. Ideal for weddings and evening wear.",
        599,
        999,
        18,
    ),
    (
        "Royal Maroon Potli",
        "potli",
        "Traditional embroidered potli with golden tassels. Handcrafted festive finish.",
        449,
        799,
        20,
    ),
    (
        "Champagne Sling Bag",
        "sling",
        "Lightweight crossbody sling in champagne gold with adjustable strap.",
        699,
        1199,
        15,
    ),
    (
        "Blush Mini Tote",
        "handbag",
        "Compact everyday tote with structured silhouette and satin lining.",
        749,
        1299,
        10,
    ),
]


def reset_schema():
    if DB_PATH.exists():
        DB_PATH.unlink()
    Base.metadata.create_all(bind=engine)


def main():
    reset_schema()
    db = SessionLocal()
    try:
        business = Business(
            name="Sneha's Bag Boutique",
            phone="+91 86172 17871",
            email="snehapaul995@gmail.com",
            address="Mahestala",
            city="Kolkata 700141",
            tagline="Your Style, Your Elegance – Beautiful Bags for Every Occasion",
            instagram="snehasbagboutique",
        )
        db.add(business)
        db.flush()

        super_user = User(
            email="super@example.com",
            name="Platform Super Admin",
            role="super_admin",
            business_id=None,
            hashed_password=get_password_hash("super1234"),
        )
        admin_user = User(
            email="admin",
            name="Sneha",
            phone="+91 86172 17871",
            role="admin",
            business_id=business.id,
            hashed_password=get_password_hash("admin@123"),
        )
        db.add_all([super_user, admin_user])

        for name, category, description, buy, sell, stock in SAMPLE_PRODUCTS:
            db.add(
                Product(
                    business_id=business.id,
                    name=name,
                    category=category,
                    description=description,
                    purchase_price=Decimal(buy),
                    selling_price=Decimal(sell),
                    stock_quantity=stock,
                    low_stock_limit=3,
                    is_published=True,
                    unit="pcs",
                )
            )
        db.flush()
        products = db.query(Product).filter(Product.business_id == business.id).all()
        potli = next((p for p in products if p.category == "potli"), products[0] if products else None)

        default_banners = [
            HomeBanner(
                business_id=business.id,
                title="Sneha's Bag Boutique",
                subtitle="Your Style, Your Elegance – Beautiful Bags for Every Occasion",
                badge="New collection",
                banner_kind="ad",
                cta_label="Shop collection",
                link_url="/shop",
                image_url="/banners/Sneha_s_Elegant_Bag_Boutique_Banner-d8dcdf43-47ac-4ad3-af0f-b04d41907742.jpg",
                sort_order=1,
            ),
            HomeBanner(
                business_id=business.id,
                title="Festive offer",
                subtitle="Flat 15% off on potli bags this week",
                badge="15% OFF",
                banner_kind="offer",
                cta_label="Shop offers",
                link_url="/shop?category=potli",
                image_url="/banners/ChatGPT_Image_Nov_21__2026__11_47_28_AM-e3979104-fbc8-4cef-b472-6454fdfba991.jpg",
                sort_order=2,
            ),
        ]
        if potli:
            default_banners.append(
                HomeBanner(
                    business_id=business.id,
                    title=potli.name,
                    subtitle="Handcrafted festive favorite – limited stock",
                    badge="Featured product",
                    banner_kind="product",
                    cta_label="View bag",
                    link_url=f"/shop/{potli.id}",
                    image_url="/banners/Sneha_s_Elegant_Bag_Boutique_Banner-d8dcdf43-47ac-4ad3-af0f-b04d41907742.jpg",
                    sort_order=3,
                    product_id=potli.id,
                )
            )
        db.add_all(default_banners)

        db.commit()
        print("Boutique ready.")
        print("  Storefront: open web home page")
        print("  Admin: admin / admin@123  (open /admin/login)")
        print("  Super admin: super@example.com / super1234")
    finally:
        db.close()


if __name__ == "__main__":
    main()