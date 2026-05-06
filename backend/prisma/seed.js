import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await prisma.broadcastedDelivery.deleteMany();
  await prisma.deliveryAssignment.deleteMany();
  await prisma.shopOrderItem.deleteMany();
  await prisma.shopOrder.deleteMany();
  await prisma.order.deleteMany();
  await prisma.item.deleteMany();
  await prisma.shop.deleteMany();
  await prisma.user.deleteMany();

  // Hash passwords
  const hashedPassword = await bcrypt.hash("password123", 10);

  // ============ USERS ============
  const user1 = await prisma.user.create({
    data: {
      fullName: "John Doe",
      email: "john@example.com",
      password: hashedPassword,
      mobile: "9876543210",
      role: "user",
      isOtpVerified: true,
      locationLon: 77.5946,
      locationLat: 12.9716,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      fullName: "Jane Smith",
      email: "jane@example.com",
      password: hashedPassword,
      mobile: "9876543211",
      role: "user",
      isOtpVerified: true,
      locationLon: 77.6245,
      locationLat: 12.9352,
    },
  });

  const owner1 = await prisma.user.create({
    data: {
      fullName: "Restaurant Owner",
      email: "owner@example.com",
      password: hashedPassword,
      mobile: "9876543212",
      role: "owner",
      isOtpVerified: true,
      locationLon: 77.5946,
      locationLat: 12.9716,
    },
  });

  const owner2 = await prisma.user.create({
    data: {
      fullName: "Pizza Palace Owner",
      email: "pizza@example.com",
      password: hashedPassword,
      mobile: "9876543213",
      role: "owner",
      isOtpVerified: true,
      locationLon: 77.6145,
      locationLat: 12.9452,
    },
  });

  const deliveryBoy1 = await prisma.user.create({
    data: {
      fullName: "Delivery Boy 1",
      email: "delivery1@example.com",
      password: hashedPassword,
      mobile: "9876543214",
      role: "deliveryBoy",
      isOtpVerified: true,
      locationLon: 77.5946,
      locationLat: 12.9716,
    },
  });

  const deliveryBoy2 = await prisma.user.create({
    data: {
      fullName: "Delivery Boy 2",
      email: "delivery2@example.com",
      password: hashedPassword,
      mobile: "9876543215",
      role: "deliveryBoy",
      isOtpVerified: true,
      locationLon: 77.6245,
      locationLat: 12.9352,
    },
  });

  console.log("✅ Users created");

  // ============ SHOPS ============
  const shop1 = await prisma.shop.create({
    data: {
      name: "Tasty Bites",
      image: "https://via.placeholder.com/300x200?text=Tasty+Bites",
      city: "Bangalore",
      state: "Karnataka",
      address: "123 MG Road, Bangalore",
      ownerId: owner1.id,
    },
  });

  const shop2 = await prisma.shop.create({
    data: {
      name: "Pizza Palace",
      image: "https://via.placeholder.com/300x200?text=Pizza+Palace",
      city: "Bangalore",
      state: "Karnataka",
      address: "456 Indiranagar, Bangalore",
      ownerId: owner2.id,
    },
  });

  console.log("✅ Shops created");

  // ============ ITEMS ============
  const items1 = await prisma.item.createMany({
    data: [
      {
        name: "Butter Chicken",
        image: "https://via.placeholder.com/300x200?text=Butter+Chicken",
        shopId: shop1.id,
        category: "North_Indian",
        price: 299,
        foodType: "non_veg",
        ratingAvg: 4.5,
        ratingCount: 120,
      },
      {
        name: "Paneer Tikka",
        image: "https://via.placeholder.com/300x200?text=Paneer+Tikka",
        shopId: shop1.id,
        category: "Snacks",
        price: 249,
        foodType: "veg",
        ratingAvg: 4.3,
        ratingCount: 85,
      },
      {
        name: "Biryani",
        image: "https://via.placeholder.com/300x200?text=Biryani",
        shopId: shop1.id,
        category: "Main_Course",
        price: 349,
        foodType: "non_veg",
        ratingAvg: 4.7,
        ratingCount: 200,
      },
    ],
  });

  const items2 = await prisma.item.createMany({
    data: [
      {
        name: "Margherita Pizza",
        image: "https://via.placeholder.com/300x200?text=Margherita",
        shopId: shop2.id,
        category: "Pizza",
        price: 399,
        foodType: "veg",
        ratingAvg: 4.6,
        ratingCount: 150,
      },
      {
        name: "Pepperoni Pizza",
        image: "https://via.placeholder.com/300x200?text=Pepperoni",
        shopId: shop2.id,
        category: "Pizza",
        price: 449,
        foodType: "non_veg",
        ratingAvg: 4.8,
        ratingCount: 180,
      },
      {
        name: "Garlic Bread",
        image: "https://via.placeholder.com/300x200?text=Garlic+Bread",
        shopId: shop2.id,
        category: "Snacks",
        price: 149,
        foodType: "veg",
        ratingAvg: 4.2,
        ratingCount: 90,
      },
    ],
  });

  console.log("✅ Items created");

  // Get the items we just created for the orders
  const allItems = await prisma.item.findMany();

  // ============ ORDERS ============
  const order1 = await prisma.order.create({
    data: {
      userId: user1.id,
      paymentMethod: "online",
      deliveryText: "123 Main Street, Apartment 4B",
      deliveryLatitude: 12.9716,
      deliveryLongitude: 77.5946,
      totalAmount: 898,
      payment: true,
      razorpayOrderId: "order_123456",
      razorpayPaymentId: "pay_123456",
    },
  });

  const order2 = await prisma.order.create({
    data: {
      userId: user2.id,
      paymentMethod: "cod",
      deliveryText: "456 Park Avenue",
      deliveryLatitude: 12.9352,
      deliveryLongitude: 77.6245,
      totalAmount: 1248,
      payment: false,
    },
  });

  console.log("✅ Orders created");

  // ============ SHOP ORDERS ============
  const shopOrder1 = await prisma.shopOrder.create({
    data: {
      orderId: order1.id,
      shopId: shop1.id,
      ownerId: owner1.id,
      subtotal: 898,
      status: "pending",
      deliveryOtp: "123456",
    },
  });

  const shopOrder2 = await prisma.shopOrder.create({
    data: {
      orderId: order2.id,
      shopId: shop2.id,
      ownerId: owner2.id,
      subtotal: 1248,
      status: "preparing",
    },
  });

  console.log("✅ Shop Orders created");

  // ============ SHOP ORDER ITEMS ============
  await prisma.shopOrderItem.createMany({
    data: [
      {
        shopOrderId: shopOrder1.id,
        itemId: allItems[0].id,
        name: "Butter Chicken",
        price: 299,
        quantity: 2,
      },
      {
        shopOrderId: shopOrder1.id,
        itemId: allItems[1].id,
        name: "Paneer Tikka",
        price: 249,
        quantity: 1,
      },
      {
        shopOrderId: shopOrder2.id,
        itemId: allItems[3].id,
        name: "Pepperoni Pizza",
        price: 449,
        quantity: 2,
      },
      {
        shopOrderId: shopOrder2.id,
        itemId: allItems[5].id,
        name: "Garlic Bread",
        price: 149,
        quantity: 2,
      },
    ],
  });

  console.log("✅ Shop Order Items created");

  // ============ DELIVERY ASSIGNMENTS ============
  const assignment1 = await prisma.deliveryAssignment.create({
    data: {
      orderId: order1.id,
      shopId: shop1.id,
      shopOrderId: shopOrder1.id,
      assignedToId: deliveryBoy1.id,
      status: "assigned",
      acceptedAt: new Date(),
    },
  });

  const assignment2 = await prisma.deliveryAssignment.create({
    data: {
      orderId: order2.id,
      shopId: shop2.id,
      shopOrderId: shopOrder2.id,
      status: "brodcasted",
    },
  });

  console.log("✅ Delivery Assignments created");

  // ============ BROADCASTED DELIVERIES ============
  await prisma.broadcastedDelivery.createMany({
    data: [
      {
        deliveryAssignmentId: assignment2.id,
        userId: deliveryBoy1.id,
      },
      {
        deliveryAssignmentId: assignment2.id,
        userId: deliveryBoy2.id,
      },
    ],
  });

  console.log("✅ Broadcasted Deliveries created");

  console.log("🎉 Database seeded successfully!");
  console.log("\n📝 Test Credentials:");
  console.log("─────────────────────────────────────");
  console.log("User Account:");
  console.log("  Email: john@example.com");
  console.log("  Password: password123");
  console.log("\nOwner Account:");
  console.log("  Email: owner@example.com");
  console.log("  Password: password123");
  console.log("\nDelivery Boy Account:");
  console.log("  Email: delivery1@example.com");
  console.log("  Password: password123");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
