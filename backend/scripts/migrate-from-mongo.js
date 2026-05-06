/**
 * ─────────────────────────────────────────────────────────────────────────────
 * VINGO: MongoDB → PostgreSQL ETL Migration Script
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Usage:
 *   1. Set both DATABASE_URL and MONGODB_URL in your .env
 *   2. Run: node scripts/migrate-from-mongo.js
 *
 * Order: Users → Shops → Items → Orders → Assignments
 *
 * This script is IDEMPOTENT — safe to run multiple times.
 * It tracks migrated Mongo IDs so it won't duplicate data.
 */

import mongoose from "mongoose";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
dotenv.config();

const prisma = new PrismaClient();

// ── Minimal Mongoose models for reading source data ───────────────────────────

const userSchema = new mongoose.Schema(
  {
    fullName: String,
    email: String,
    password: String,
    mobile: String,
    role: String,
    resetOtp: String,
    isOtpVerified: Boolean,
    otpExpires: Date,
    socketId: String,
    isOnline: Boolean,
    location: {
      type: { type: String },
      coordinates: [Number],
    },
  },
  { timestamps: true }
);

const shopSchema = new mongoose.Schema(
  {
    name: String,
    image: String,
    owner: mongoose.Schema.Types.ObjectId,
    city: String,
    state: String,
    address: String,
    items: [mongoose.Schema.Types.ObjectId],
  },
  { timestamps: true }
);

const itemSchema = new mongoose.Schema(
  {
    name: String,
    image: String,
    shop: mongoose.Schema.Types.ObjectId,
    category: String,
    price: Number,
    foodType: String,
    rating: { average: Number, count: Number },
  },
  { timestamps: true }
);

const orderItemSchema = new mongoose.Schema({ item: mongoose.Schema.Types.ObjectId, name: String, price: Number, quantity: Number });
const shopOrderSchema = new mongoose.Schema({
  shop: mongoose.Schema.Types.ObjectId,
  owner: mongoose.Schema.Types.ObjectId,
  subtotal: Number,
  shopOrderItems: [orderItemSchema],
  status: String,
  assignment: mongoose.Schema.Types.ObjectId,
  assignedDeliveryBoy: mongoose.Schema.Types.ObjectId,
  deliveryOtp: String,
  otpExpires: Date,
  deliveredAt: Date,
});
const orderSchema = new mongoose.Schema(
  {
    user: mongoose.Schema.Types.ObjectId,
    paymentMethod: String,
    deliveryAddress: { text: String, latitude: Number, longitude: Number },
    totalAmount: Number,
    shopOrders: [shopOrderSchema],
    payment: Boolean,
    razorpayOrderId: String,
    razorpayPaymentId: String,
  },
  { timestamps: true }
);

const assignmentSchema = new mongoose.Schema(
  {
    order: mongoose.Schema.Types.ObjectId,
    shop: mongoose.Schema.Types.ObjectId,
    shopOrderId: mongoose.Schema.Types.ObjectId,
    brodcastedTo: [mongoose.Schema.Types.ObjectId],
    assignedTo: mongoose.Schema.Types.ObjectId,
    status: String,
    acceptedAt: Date,
  },
  { timestamps: true }
);

const MongoUser = mongoose.model("User", userSchema);
const MongoShop = mongoose.model("Shop", shopSchema);
const MongoItem = mongoose.model("Item", itemSchema);
const MongoOrder = mongoose.model("Order", orderSchema);
const MongoAssignment = mongoose.model("DeliveryAssignment", assignmentSchema);

// ── ID mapping tables (Mongo ObjectId → Postgres cuid) ───────────────────────
const userIdMap = {};
const shopIdMap = {};
const itemIdMap = {};
const orderIdMap = {};
const shopOrderIdMap = {}; // key: "orderId_shopId" → pg shopOrder id

// ── Enum converters ───────────────────────────────────────────────────────────
const toItemCategory = (c) =>
  ({
    "Snacks": "Snacks",
    "Main Course": "Main_Course",
    "Desserts": "Desserts",
    "Pizza": "Pizza",
    "Burgers": "Burgers",
    "Sandwiches": "Sandwiches",
    "South Indian": "South_Indian",
    "North Indian": "North_Indian",
    "Chinese": "Chinese",
    "Fast Food": "Fast_Food",
    "Others": "Others",
  }[c] || "Others");

const toFoodType = (f) => (f === "non veg" ? "non_veg" : "veg");

const toShopOrderStatus = (s) =>
  ({
    pending: "pending",
    preparing: "preparing",
    "out of delivery": "out_of_delivery",
    delivered: "delivered",
  }[s] || "pending");

const toAssignmentStatus = (s) =>
  ({ brodcasted: "brodcasted", assigned: "assigned", completed: "completed" }[s] || "brodcasted");

// ── Step 1: Migrate Users ─────────────────────────────────────────────────────
async function migrateUsers() {
  console.log("\n📦 Migrating Users...");
  const users = await MongoUser.find({});
  let count = 0;

  for (const u of users) {
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    if (existing) {
      userIdMap[u._id.toString()] = existing.id;
      continue;
    }

    const pgUser = await prisma.user.create({
      data: {
        fullName: u.fullName || "Unknown",
        email: u.email,
        password: u.password || null,
        mobile: u.mobile || "0000000000",
        role: u.role || "user",
        isOtpVerified: u.isOtpVerified || false,
        isOnline: false,
        locationLon: u.location?.coordinates?.[0] || 0,
        locationLat: u.location?.coordinates?.[1] || 0,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      },
    });
    userIdMap[u._id.toString()] = pgUser.id;
    count++;
  }

  console.log(`✅ Users migrated: ${count} new, ${users.length - count} already existed`);
}

// ── Step 2: Migrate Shops ─────────────────────────────────────────────────────
async function migrateShops() {
  console.log("\n📦 Migrating Shops...");
  const shops = await MongoShop.find({});
  let count = 0;

  for (const s of shops) {
    const ownerId = userIdMap[s.owner?.toString()];
    if (!ownerId) {
      console.warn(`⚠️  Shop "${s.name}" skipped — owner not found`);
      continue;
    }

    const existing = await prisma.shop.findUnique({ where: { ownerId } });
    if (existing) {
      shopIdMap[s._id.toString()] = existing.id;
      continue;
    }

    const pgShop = await prisma.shop.create({
      data: {
        name: s.name,
        image: s.image,
        city: s.city,
        state: s.state,
        address: s.address,
        ownerId,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      },
    });
    shopIdMap[s._id.toString()] = pgShop.id;
    count++;
  }

  console.log(`✅ Shops migrated: ${count}`);
}

// ── Step 3: Migrate Items ─────────────────────────────────────────────────────
async function migrateItems() {
  console.log("\n📦 Migrating Items...");
  const items = await MongoItem.find({});
  let count = 0;

  for (const i of items) {
    const shopId = shopIdMap[i.shop?.toString()];
    if (!shopId) continue;

    const pgItem = await prisma.item.create({
      data: {
        name: i.name,
        image: i.image,
        shopId,
        category: toItemCategory(i.category),
        price: i.price || 0,
        foodType: toFoodType(i.foodType),
        ratingAvg: i.rating?.average || 0,
        ratingCount: i.rating?.count || 0,
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
      },
    });
    itemIdMap[i._id.toString()] = pgItem.id;
    count++;
  }

  console.log(`✅ Items migrated: ${count}`);
}

// ── Step 4: Migrate Orders (with nested ShopOrders + Items) ──────────────────
async function migrateOrders() {
  console.log("\n📦 Migrating Orders...");
  const orders = await MongoOrder.find({});
  let count = 0;

  for (const o of orders) {
    const userId = userIdMap[o.user?.toString()];
    if (!userId) continue;

    const pgOrder = await prisma.order.create({
      data: {
        userId,
        paymentMethod: o.paymentMethod === "cod" ? "cod" : "online",
        deliveryText: o.deliveryAddress?.text || "",
        deliveryLatitude: o.deliveryAddress?.latitude || 0,
        deliveryLongitude: o.deliveryAddress?.longitude || 0,
        totalAmount: o.totalAmount || 0,
        payment: o.payment || false,
        razorpayOrderId: o.razorpayOrderId || null,
        razorpayPaymentId: o.razorpayPaymentId || null,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      },
    });
    orderIdMap[o._id.toString()] = pgOrder.id;
    count++;

    // Migrate nested shop orders
    for (const so of o.shopOrders || []) {
      const shopId = shopIdMap[so.shop?.toString()];
      const ownerId = userIdMap[so.owner?.toString()];
      if (!shopId || !ownerId) continue;

      const pgShopOrder = await prisma.shopOrder.create({
        data: {
          orderId: pgOrder.id,
          shopId,
          ownerId,
          subtotal: so.subtotal || 0,
          status: toShopOrderStatus(so.status),
          deliveryOtp: so.deliveryOtp || null,
          otpExpires: so.otpExpires || null,
          deliveredAt: so.deliveredAt || null,
          assignedDeliveryBoyId: so.assignedDeliveryBoy
            ? userIdMap[so.assignedDeliveryBoy.toString()] || null
            : null,
        },
      });

      shopOrderIdMap[so._id.toString()] = pgShopOrder.id;

      // Migrate line items
      for (const item of so.shopOrderItems || []) {
        const itemId = itemIdMap[item.item?.toString()];
        if (!itemId) continue;
        await prisma.shopOrderItem.create({
          data: {
            shopOrderId: pgShopOrder.id,
            itemId,
            name: item.name || "",
            price: item.price || 0,
            quantity: item.quantity || 1,
          },
        });
      }
    }
  }

  console.log(`✅ Orders migrated: ${count}`);
}

// ── Step 5: Migrate Delivery Assignments ──────────────────────────────────────
async function migrateAssignments() {
  console.log("\n📦 Migrating Delivery Assignments...");
  const assignments = await MongoAssignment.find({});
  let count = 0;

  for (const a of assignments) {
    const shopOrderId = shopOrderIdMap[a.shopOrderId?.toString()];
    const shopId = shopIdMap[a.shop?.toString()];
    const orderId = orderIdMap[a.order?.toString()];
    if (!shopOrderId || !shopId || !orderId) continue;

    const existing = await prisma.deliveryAssignment.findUnique({ where: { shopOrderId } });
    if (existing) continue;

    const pgAssignment = await prisma.deliveryAssignment.create({
      data: {
        orderId,
        shopId,
        shopOrderId,
        assignedToId: a.assignedTo ? userIdMap[a.assignedTo.toString()] || null : null,
        status: toAssignmentStatus(a.status),
        acceptedAt: a.acceptedAt || null,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      },
    });
    count++;

    // Migrate brodcastedTo array → join table
    for (const uid of a.brodcastedTo || []) {
      const pgUserId = userIdMap[uid.toString()];
      if (!pgUserId) continue;
      await prisma.broadcastedDelivery.upsert({
        where: {
          deliveryAssignmentId_userId: {
            deliveryAssignmentId: pgAssignment.id,
            userId: pgUserId,
          },
        },
        update: {},
        create: { deliveryAssignmentId: pgAssignment.id, userId: pgUserId },
      });
    }
  }

  console.log(`✅ Assignments migrated: ${count}`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🚀 Starting Vingo MongoDB → PostgreSQL migration...");
  console.log("━".repeat(60));

  await mongoose.connect(process.env.MONGODB_URL);
  console.log("✅ MongoDB connected");

  await prisma.$connect();
  console.log("✅ PostgreSQL connected");

  await migrateUsers();
  await migrateShops();
  await migrateItems();
  await migrateOrders();
  await migrateAssignments();

  console.log("\n" + "━".repeat(60));
  console.log("🎉 Migration complete!");
}

main()
  .catch((e) => {
    console.error("❌ Migration failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await mongoose.disconnect();
    await prisma.$disconnect();
  });
