from decimal import Decimal, ROUND_HALF_UP


def sale_price(mrp: Decimal, discount_percent: int | None) -> Decimal:
    """Price the customer pays. selling_price is the MRP."""
    price = Decimal(mrp or 0)
    off = int(discount_percent or 0)
    if off <= 0:
        return price
    if off >= 100:
        return Decimal("0")
    return (price * Decimal(100 - off) / Decimal(100)).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
