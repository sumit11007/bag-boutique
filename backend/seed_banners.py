"""Add default home banners if none exist. PYTHONPATH=. python3 seed_banners.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.core.database import Base, SessionLocal, engine
from app.models import boutique  # noqa: F401
from app.models.boutique import HomeBanner
from app.models.entities import Business, Product

Base.metadata.create_all(bind=engine)


def main():
    db = SessionLocal()
    try:
        business = db.query(Business).first()
        if not business:
            print("No business found. Run seed_boutique.py first.")
            return
        if db.query(HomeBanner).filter(HomeBanner.business_id == business.id).count():
            print("Banners already exist.")
            return
        potli = db.query(Product).filter(Product.business_id == business.id, Product.category == "potli").first()
        rows = [
            HomeBanner(
                business_id=business.id,
                title="Sneha's Bag Boutique",
                subtitle="Your Style, Your Elegance",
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
                subtitle="Flat 15% off on potli bags",
                badge="15% OFF",
                banner_kind="offer",
                cta_label="Shop offers",
                link_url="/shop?category=potli",
                image_url="/banners/ChatGPT_Image_Nov_21__2026__11_47_28_AM-e3979104-fbc8-4cef-b472-6454fdfba991.jpg",
                sort_order=2,
            ),
        ]
        if potli:
            rows.append(
                HomeBanner(
                    business_id=business.id,
                    title=potli.name,
                    subtitle="Limited stock – order today",
                    badge="Featured",
                    banner_kind="product",
                    cta_label="View product",
                    link_url=f"/shop/{potli.id}",
                    image_url="/banners/Sneha_s_Elegant_Bag_Boutique_Banner-d8dcdf43-47ac-4ad3-af0f-b04d41907742.jpg",
                    sort_order=3,
                    product_id=potli.id,
                )
            )
        db.add_all(rows)
        db.commit()
        print(f"Added {len(rows)} banners.")
    finally:
        db.close()


if __name__ == "__main__":
    main()