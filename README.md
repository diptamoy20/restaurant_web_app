# 🍕 Vingo — MongoDB → PostgreSQL Migration

> Full-stack food delivery app refactored from **MongoDB/Mongoose → PostgreSQL/Prisma**

---

## 📋 What Changed

| Concern | Before (MongoDB) | After (PostgreSQL) |
|---|---|---|
| ORM | Mongoose | **Prisma 5** |
| IDs | `_id` ObjectId | `id` cuid (string) |
| Embedded docs | Nested schemas | Normalized tables |
| Arrays of refs | `ObjectId[]` fields | FK relations / join tables |
| Geo queries | `2dsphere` index | Haversine via raw SQL |
| Case-insensitive text | `$regex` | `mode: "insensitive"` |
| Transactions | Session-based | `prisma.$transaction()` |

### Schema mapping

```
MongoDB Collection     →  PostgreSQL Tables
─────────────────────────────────────────────
User                   →  users
Shop                   →  shops
Item                   →  items
Order (top-level)      →  orders
Order.shopOrders[]     →  shop_orders
shopOrder.items[]      →  shop_order_items
DeliveryAssignment     →  delivery_assignments
assignment.brodcastedTo[] → broadcasted_deliveries  (join table)
```

---

## 🚀 Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ running locally (or Supabase / Neon / Railway)
- npm

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Fill in your DATABASE_URL and other secrets in .env
```

**Create the database:**
```bash
psql -U postgres -c "CREATE DATABASE vingo_db;"
```

**Run Prisma migrations:**
```bash
npm run db:generate    # generate Prisma client
npm run db:migrate     # apply schema to PostgreSQL
```

**Start the server:**
```bash
npm run dev
```

**Optional — open Prisma Studio (visual DB GUI):**
```bash
npm run db:studio
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

---

## 🔄 Data Migration (MongoDB → PostgreSQL)

If you have existing data in MongoDB:

```bash
# 1. Add MONGODB_URL to backend/.env
# 2. Run the ETL script
cd backend
npm run migrate:from-mongo
```

The script is **idempotent** — safe to run multiple times. It:
- Extracts all documents from MongoDB
- Transforms enums, embedded arrays, geo coordinates
- Loads into PostgreSQL using Prisma
- Tracks ID mappings so no duplicates are created

---

## 📁 Project Structure

```
vingo-pg/
├── backend/
│   ├── config/
│   │   └── db.js              # Prisma client singleton
│   ├── controllers/
│   │   ├── auth.controllers.js
│   │   ├── user.controllers.js
│   │   ├── shop.controllers.js
│   │   ├── item.controllers.js
│   │   └── order.controllers.js   # includes transactions
│   ├── middlewares/
│   │   ├── isAuth.js
│   │   └── multer.js
│   ├── prisma/
│   │   └── schema.prisma      # ← The source of truth for your DB
│   ├── routes/
│   ├── scripts/
│   │   └── migrate-from-mongo.js  # ETL migration script
│   ├── utils/
│   │   ├── cloudinary.js
│   │   ├── mail.js
│   │   └── token.js
│   ├── socket.js
│   ├── index.js
│   └── package.json
└── frontend/                  # React + Vite (unchanged except _id → id)
```

---

## ⚡ Key Code Patterns

### Before (Mongoose)
```js
// Creating an order
const order = await Order.create({ user: req.userId, shopOrders, ... })
await order.populate('shopOrders.shop')
```

### After (Prisma)
```js
// Creating an order atomically with nested relations
const order = await prisma.$transaction(async (tx) => {
  return tx.order.create({
    data: {
      userId: req.userId,
      shopOrders: {
        create: shopIds.map(shopId => ({
          shopId, ownerId: shopMap[shopId].ownerId,
          shopOrderItems: { create: items.map(...) }
        }))
      }
    },
    include: { shopOrders: { include: { shop: true } } }
  })
})
```

### Transactions (Critical for orders/payments)
```js
// Atomic: assign delivery boy + update shop order status
await prisma.$transaction([
  prisma.deliveryAssignment.update({ where: { id }, data: { assignedToId, status: 'assigned' } }),
  prisma.shopOrder.update({ where: { id }, data: { status: 'out_of_delivery', deliveryOtp } })
])
```

---

## 🗺️ Geo Queries

MongoDB had `2dsphere` + `$near`. In PostgreSQL we use Haversine:

```sql
SELECT id, "fullName", "socketId"
FROM users
WHERE role = 'deliveryBoy' AND "isOnline" = true
AND (
  6371 * acos(
    cos(radians(:lat)) * cos(radians("locationLat"))
    * cos(radians("locationLon") - radians(:lon))
    + sin(radians(:lat)) * sin(radians("locationLat"))
  )
) < 10  -- within 10km
```

Called in Prisma with `prisma.$queryRaw`.

> **Tip:** For production, add `PostGIS` extension for full spatial indexing.

---

## 📈 Performance Indexes

All indexes are defined in `schema.prisma`:

```
users      → email, role
shops      → city (for getShopByCity)
items      → shopId, category
orders     → userId
shop_orders → orderId, shopId, ownerId
```

---

## 🧯 Rollback Strategy

1. **Keep MongoDB running** during migration
2. Test PostgreSQL environment on staging first
3. Use feature flags to switch DB layer
4. The migration script can be re-run safely
5. Only decommission MongoDB after 2+ weeks of stable production

---

## 🔧 Environment Variables

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/vingo_db"
JWT_SECRET=your_secret
EMAIL=your@gmail.com
PASS=gmail_app_password
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
CLIENT_URL=http://localhost:5173
MONGODB_URL=...   # only needed for migration
```
