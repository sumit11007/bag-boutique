# HisabEasy — product spec (POC)

## Positioning

**"Business software anyone can use without training."**

Target: small retail shops in India (stationery, gifts, accessories) using notebooks or heavy billing apps.

## Modes

- **Simple (default):** Sell, Stock, Add, Credit, Home summary – bottom nav only.
- **Advanced (toggle on home):** Cash/UPI/credit split today, future GST/ledgers in v2.

## Core user journeys

### Morning (30 seconds)

1. Open app → greeting + yesterday sales/profit
2. See low stock + who owes money
3. Tap Sell when customer arrives

### Billing (5–10 seconds target)

1. Sell → search product
2. Tap product → adjust qty
3. Cash / UPI / Credit
4. Complete → stock updated, invoice ready, WhatsApp share

### Customer credit

1. Customers tab → filter outstanding balances
2. Receive payment or send WhatsApp reminder

## Data model (summary)

- `businesses`, `users`
- `products` + `stock_movements` (audit trail)
- `customers`, `payments`
- `sales`, `sale_items` (snapshot names/prices at sale time)

## API surface

- `POST /api/auth/register|login`
- `GET /api/dashboard/summary|morning-brief|recent-sales`
- `POST /api/dashboard/ask`
- CRUD-ish `products`, `customers`
- `POST /api/sales` (atomic: sale + items + stock + customer balance)
- `GET /api/sales`

## Differentiators implemented in POC

1. Five-action navigation
2. Ask-your-shop (rule-based assistant)
3. Smart stock hints (14-day velocity)
4. WhatsApp share for bills and reminders
5. Minimal product form

## Success metrics (pilot)

- Median time to complete a 3-item bill
- % of owners who complete first bill without help
- Daily active use (home screen views)