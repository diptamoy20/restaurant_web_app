import prisma from "../config/db.js";
import { sendDeliveryOtpMail } from "../utils/mail.js";
import RazorPay from "razorpay";
import dotenv from "dotenv";
dotenv.config();

const instance = new RazorPay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ─── Helper: build order payload for socket emission ────────────────────────
function buildSocketPayload(order, shopOrder) {
  return {
    id: order.id,
    paymentMethod: order.paymentMethod,
    user: order.user,
    shopOrders: shopOrder,
    createdAt: order.createdAt,
    deliveryAddress: {
      text: order.deliveryText,
      latitude: order.deliveryLatitude,
      longitude: order.deliveryLongitude,
    },
    payment: order.payment,
  };
}

// ─── Place Order ─────────────────────────────────────────────────────────────
export const placeOrder = async (req, res) => {
  try {
    const { cartItems, paymentMethod, deliveryAddress, totalAmount } = req.body;

    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ message: "cart is empty" });
    }
    if (!deliveryAddress.text || !deliveryAddress.latitude || !deliveryAddress.longitude) {
      return res.status(400).json({ message: "send complete deliveryAddress" });
    }

    // Group cart items by shopId
    const groupByShop = {};
    cartItems.forEach((item) => {
      if (!groupByShop[item.shop]) groupByShop[item.shop] = [];
      groupByShop[item.shop].push(item);
    });

    // Validate all shops exist
    const shopIds = Object.keys(groupByShop);
    const shops = await prisma.shop.findMany({
      where: { id: { in: shopIds } },
      include: { owner: true },
    });
    if (shops.length !== shopIds.length) {
      return res.status(400).json({ message: "one or more shops not found" });
    }

    const shopMap = Object.fromEntries(shops.map((s) => [s.id, s]));

    // ── ONLINE PAYMENT: create Razorpay order first, then DB order ──────────
    if (paymentMethod === "online") {
      const razorOrder = await instance.orders.create({
        amount: Math.round(totalAmount * 100),
        currency: "INR",
        receipt: `receipt_${Date.now()}`,
      });

      // Use a transaction to atomically create order + shopOrders + items
      const newOrder = await prisma.$transaction(async (tx) => {
        const order = await tx.order.create({
          data: {
            userId: req.userId,
            paymentMethod,
            deliveryText: deliveryAddress.text,
            deliveryLatitude: deliveryAddress.latitude,
            deliveryLongitude: deliveryAddress.longitude,
            totalAmount,
            razorpayOrderId: razorOrder.id,
            payment: false,
            shopOrders: {
              create: shopIds.map((shopId) => {
                const shop = shopMap[shopId];
                const items = groupByShop[shopId];
                const subtotal = items.reduce(
                  (sum, i) => sum + Number(i.price) * Number(i.quantity),
                  0
                );
                return {
                  shopId,
                  ownerId: shop.ownerId,
                  subtotal,
                  shopOrderItems: {
                    create: items.map((i) => ({
                      itemId: i.id,
                      name: i.name,
                      price: Number(i.price),
                      quantity: Number(i.quantity),
                    })),
                  },
                };
              }),
            },
          },
        });
        return order;
      });

      return res.status(200).json({ razorOrder, orderId: newOrder.id });
    }

    // ── COD: create order + emit socket events ───────────────────────────────
    const newOrder = await prisma.$transaction(async (tx) => {
      return tx.order.create({
        data: {
          userId: req.userId,
          paymentMethod,
          deliveryText: deliveryAddress.text,
          deliveryLatitude: deliveryAddress.latitude,
          deliveryLongitude: deliveryAddress.longitude,
          totalAmount,
          payment: false,
          shopOrders: {
            create: shopIds.map((shopId) => {
              const shop = shopMap[shopId];
              const items = groupByShop[shopId];
              const subtotal = items.reduce(
                (sum, i) => sum + Number(i.price) * Number(i.quantity),
                0
              );
              return {
                shopId,
                ownerId: shop.ownerId,
                subtotal,
                shopOrderItems: {
                  create: items.map((i) => ({
                    itemId: i.id,
                    name: i.name,
                    price: Number(i.price),
                    quantity: Number(i.quantity),
                  })),
                },
              };
            }),
          },
        },
        include: {
          user: { select: { id: true, fullName: true, email: true, mobile: true } },
          shopOrders: {
            include: {
              shop: { select: { id: true, name: true } },
              shopOrderItems: {
                include: { item: { select: { name: true, image: true, price: true } } },
              },
            },
          },
        },
      });
    });

    // Emit socket events to each shop owner
    const io = req.app.get("io");
    if (io) {
      for (const shopOrder of newOrder.shopOrders) {
        const owner = await prisma.user.findUnique({
          where: { id: shopOrder.ownerId },
          select: { socketId: true },
        });
        if (owner?.socketId) {
          io.to(owner.socketId).emit("newOrder", buildSocketPayload(newOrder, shopOrder));
        }
      }
    }

    return res.status(201).json(newOrder);
  } catch (error) {
    return res.status(500).json({ message: `place order error ${error.message}` });
  }
};

// ─── Verify Razorpay Payment ─────────────────────────────────────────────────
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_payment_id, orderId } = req.body;

    const payment = await instance.payments.fetch(razorpay_payment_id);
    if (!payment || payment.status !== "captured") {
      return res.status(400).json({ message: "payment not captured" });
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: { payment: true, razorpayPaymentId: razorpay_payment_id },
      include: {
        user: { select: { id: true, fullName: true, email: true, mobile: true } },
        shopOrders: {
          include: {
            shop: { select: { id: true, name: true } },
            shopOrderItems: {
              include: { item: { select: { name: true, image: true, price: true } } },
            },
          },
        },
      },
    });

    if (!order) {
      return res.status(400).json({ message: "order not found" });
    }

    const io = req.app.get("io");
    if (io) {
      for (const shopOrder of order.shopOrders) {
        const owner = await prisma.user.findUnique({
          where: { id: shopOrder.ownerId },
          select: { socketId: true },
        });
        if (owner?.socketId) {
          io.to(owner.socketId).emit("newOrder", buildSocketPayload(order, shopOrder));
        }
      }
    }

    return res.status(200).json(order);
  } catch (error) {
    return res.status(500).json({ message: `verify payment error ${error.message}` });
  }
};

// ─── Get My Orders (user / owner / deliveryBoy) ──────────────────────────────
export const getMyOrders = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });

    if (user.role === "user") {
      const orders = await prisma.order.findMany({
        where: { userId: req.userId },
        orderBy: { createdAt: "desc" },
        include: {
          shopOrders: {
            include: {
              shop: { select: { name: true } },
              shopOrderItems: {
                include: { item: { select: { name: true, image: true, price: true } } },
              },
            },
          },
        },
      });
      return res.status(200).json(orders);
    }

    if (user.role === "owner") {
      const shopOrders = await prisma.shopOrder.findMany({
        where: { ownerId: req.userId },
        orderBy: { createdAt: "desc" },
        include: {
          order: {
            include: {
              user: true,
            },
          },
          shop: { select: { name: true } },
          shopOrderItems: {
            include: { item: { select: { name: true, image: true, price: true } } },
          },
          deliveryAssignment: {
            include: { assignedTo: { select: { fullName: true, mobile: true } } },
          },
        },
      });

      const mapped = shopOrders.map((so) => ({
        id: so.order.id,
        paymentMethod: so.order.paymentMethod,
        user: so.order.user,
        shopOrders: so,
        createdAt: so.createdAt,
        deliveryAddress: {
          text: so.order.deliveryText,
          latitude: so.order.deliveryLatitude,
          longitude: so.order.deliveryLongitude,
        },
        payment: so.order.payment,
      }));

      return res.status(200).json(mapped);
    }

    if (user.role === "deliveryBoy") {
      const assignments = await prisma.deliveryAssignment.findMany({
        where: { assignedToId: req.userId },
        include: {
          shopOrder: {
            include: {
              order: { include: { user: true } },
              shop: { select: { name: true } },
              shopOrderItems: {
                include: { item: { select: { name: true, image: true, price: true } } },
              },
            },
          },
        },
      });
      return res.status(200).json(assignments);
    }
  } catch (error) {
    return res.status(500).json({ message: `get my orders error ${error.message}` });
  }
};

// ─── Update Shop Order Status ─────────────────────────────────────────────────
export const updateShopOrderStatus = async (req, res) => {
  try {
    const { shopOrderId } = req.params;
    const { status } = req.body;

    const shopOrder = await prisma.shopOrder.update({
      where: { id: shopOrderId },
      data: { status },
      include: {
        order: {
          include: { user: true },
        },
      },
    });

    // Notify user via socket
    const io = req.app.get("io");
    if (io) {
      const userRecord = await prisma.user.findUnique({
        where: { id: shopOrder.order.userId },
        select: { socketId: true },
      });
      if (userRecord?.socketId) {
        io.to(userRecord.socketId).emit("orderStatusUpdate", {
          shopOrderId,
          status,
        });
      }
    }

    return res.status(200).json(shopOrder);
  } catch (error) {
    return res.status(500).json({ message: `update status error ${error.message}` });
  }
};

// ─── Broadcast to Delivery Boys ───────────────────────────────────────────────
export const broadcastToDeliveryBoys = async (req, res) => {
  try {
    const { shopOrderId } = req.params;

    const shopOrder = await prisma.shopOrder.findUnique({
      where: { id: shopOrderId },
      include: {
        order: true,
        shop: true,
      },
    });

    if (!shopOrder) return res.status(400).json({ message: "shop order not found" });

    // Find nearby delivery boys (Haversine via raw SQL)
    const nearbyBoys = await prisma.$queryRaw`
      SELECT id, "fullName", mobile, "socketId", "locationLat", "locationLon"
      FROM users
      WHERE role = 'deliveryBoy'
        AND "isOnline" = true
        AND (
          6371 * acos(
            cos(radians(${shopOrder.shop.address}))  
            * cos(radians("locationLat"))
            * cos(radians("locationLon") - radians(${shopOrder.order.deliveryLongitude}))
            + sin(radians(${shopOrder.order.deliveryLatitude}))
            * sin(radians("locationLat"))
          )
        ) < 10
    `;

    // Create delivery assignment
    let assignment = await prisma.deliveryAssignment.findUnique({
      where: { shopOrderId },
    });

    if (!assignment) {
      assignment = await prisma.deliveryAssignment.create({
        data: {
          orderId: shopOrder.orderId,
          shopId: shopOrder.shopId,
          shopOrderId,
          status: "brodcasted",
        },
      });
    }

    const io = req.app.get("io");
    for (const boy of nearbyBoys) {
      // Record broadcast
      await prisma.broadcastedDelivery.upsert({
        where: {
          deliveryAssignmentId_userId: {
            deliveryAssignmentId: assignment.id,
            userId: boy.id,
          },
        },
        update: {},
        create: { deliveryAssignmentId: assignment.id, userId: boy.id },
      });

      if (io && boy.socketId) {
        io.to(boy.socketId).emit("newDeliveryRequest", {
          assignmentId: assignment.id,
          shopOrder,
        });
      }
    }

    return res.status(200).json({ message: "broadcasted", assignment });
  } catch (error) {
    return res.status(500).json({ message: `broadcast error ${error.message}` });
  }
};

// ─── Accept Delivery ─────────────────────────────────────────────────────────
export const acceptDelivery = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    const assignment = await prisma.deliveryAssignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment || assignment.status !== "brodcasted") {
      return res.status(400).json({ message: "assignment not available" });
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    // Transaction: assign delivery boy + update shopOrder with OTP
    const [updatedAssignment] = await prisma.$transaction([
      prisma.deliveryAssignment.update({
        where: { id: assignmentId },
        data: {
          assignedToId: req.userId,
          status: "assigned",
          acceptedAt: new Date(),
        },
      }),
      prisma.shopOrder.update({
        where: { id: assignment.shopOrderId },
        data: {
          assignedDeliveryBoyId: req.userId,
          deliveryOtp: otp,
          otpExpires,
          status: "out_of_delivery",
        },
      }),
    ]);

    // Email OTP to user
    const shopOrder = await prisma.shopOrder.findUnique({
      where: { id: assignment.shopOrderId },
      include: { order: { include: { user: true } } },
    });

    await sendDeliveryOtpMail(shopOrder.order.user.email, otp);

    return res.status(200).json({ message: "delivery accepted", assignment: updatedAssignment });
  } catch (error) {
    return res.status(500).json({ message: `accept delivery error ${error.message}` });
  }
};

// ─── Verify Delivery OTP ─────────────────────────────────────────────────────
export const verifyDeliveryOtp = async (req, res) => {
  try {
    const { shopOrderId } = req.params;
    const { otp } = req.body;

    const shopOrder = await prisma.shopOrder.findUnique({
      where: { id: shopOrderId },
    });

    if (!shopOrder || shopOrder.deliveryOtp !== otp || shopOrder.otpExpires < new Date()) {
      return res.status(400).json({ message: "invalid/expired OTP" });
    }

    await prisma.$transaction([
      prisma.shopOrder.update({
        where: { id: shopOrderId },
        data: { status: "delivered", deliveredAt: new Date(), deliveryOtp: null },
      }),
      prisma.deliveryAssignment.update({
        where: { shopOrderId },
        data: { status: "completed" },
      }),
    ]);

    return res.status(200).json({ message: "delivery confirmed" });
  } catch (error) {
    return res.status(500).json({ message: `verify delivery OTP error ${error.message}` });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        shopOrders: {
          include: {
            shop: { select: { id: true, name: true } },
            shopOrderItems: {
              include: { item: { select: { name: true, image: true, price: true } } },
            },
            deliveryAssignment: {
              include: {
                assignedTo: {
                  select: {
                    id: true,
                    fullName: true,
                    mobile: true,
                    locationLat: true,
                    locationLon: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ message: "order not found" });
    }

    const mapped = {
      ...order,
      deliveryAddress: {
        text: order.deliveryText,
        latitude: order.deliveryLatitude,
        longitude: order.deliveryLongitude,
      },
      shopOrders: order.shopOrders.map((shopOrder) => ({
        ...shopOrder,
        assignedDeliveryBoy: shopOrder.deliveryAssignment?.assignedTo || null,
      })),
    };

    return res.status(200).json(mapped);
  } catch (error) {
    return res.status(500).json({ message: `get order by id error ${error.message}` });
  }
};

export const getAvailableAssignments = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || user.role !== "deliveryBoy") {
      return res.status(403).json({ message: "forbidden" });
    }

    const assignments = await prisma.deliveryAssignment.findMany({
      where: { status: "brodcasted" },
      include: {
        shop: { select: { name: true } },
        shopOrder: {
          include: {
            shopOrderItems: true,
            order: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const mapped = assignments.map((assignment) => ({
      assignmentId: assignment.id,
      shopName: assignment.shop.name,
      deliveryAddress: {
        text: assignment.shopOrder.order.deliveryText,
        latitude: assignment.shopOrder.order.deliveryLatitude,
        longitude: assignment.shopOrder.order.deliveryLongitude,
      },
      items: assignment.shopOrder.shopOrderItems,
      subtotal: assignment.shopOrder.subtotal,
    }));

    return res.status(200).json(mapped);
  } catch (error) {
    return res.status(500).json({ message: `get assignments error ${error.message}` });
  }
};

export const getCurrentDeliveryOrder = async (req, res) => {
  try {
    const assignment = await prisma.deliveryAssignment.findFirst({
      where: {
        assignedToId: req.userId,
        status: "assigned",
      },
      orderBy: { acceptedAt: "desc" },
      include: {
        shopOrder: {
          include: {
            shop: { select: { name: true } },
            shopOrderItems: {
              include: { item: { select: { name: true, image: true, price: true } } },
            },
            order: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });

    if (!assignment) {
      return res.status(200).json(null);
    }

    return res.status(200).json({
      id: assignment.shopOrder.order.id,
      user: assignment.shopOrder.order.user,
      shopOrder: assignment.shopOrder,
      deliveryAddress: {
        text: assignment.shopOrder.order.deliveryText,
        latitude: assignment.shopOrder.order.deliveryLatitude,
        longitude: assignment.shopOrder.order.deliveryLongitude,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: `get current delivery order error ${error.message}` });
  }
};

export const getTodayDeliveries = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const deliveries = await prisma.deliveryAssignment.findMany({
      where: {
        assignedToId: req.userId,
        status: "completed",
        updatedAt: {
          gte: startOfDay,
        },
      },
      select: {
        updatedAt: true,
      },
    });

    const hourlyMap = deliveries.reduce((acc, entry) => {
      const hour = new Date(entry.updatedAt).getHours();
      acc[hour] = (acc[hour] || 0) + 1;
      return acc;
    }, {});

    const result = Object.entries(hourlyMap).map(([hour, count]) => ({
      hour: Number(hour),
      count,
    }));

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ message: `get today deliveries error ${error.message}` });
  }
};
