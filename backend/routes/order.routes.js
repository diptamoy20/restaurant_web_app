import express from "express";
import {
  placeOrder,
  verifyPayment,
  getMyOrders,
  updateShopOrderStatus,
  broadcastToDeliveryBoys,
  acceptDelivery,
  verifyDeliveryOtp,
  getOrderById,
  getAvailableAssignments,
  getCurrentDeliveryOrder,
  getTodayDeliveries,
} from "../controllers/order.controllers.js";
import isAuth from "../middlewares/isAuth.js";

const orderRouter = express.Router();

orderRouter.post("/place", isAuth, placeOrder);
orderRouter.post("/verify-payment", isAuth, verifyPayment);
orderRouter.get("/my", isAuth, getMyOrders);
orderRouter.get("/assignments", isAuth, getAvailableAssignments);
orderRouter.get("/current-order", isAuth, getCurrentDeliveryOrder);
orderRouter.get("/today-deliveries", isAuth, getTodayDeliveries);
orderRouter.put("/shop-order/:shopOrderId/status", isAuth, updateShopOrderStatus);
orderRouter.post("/shop-order/:shopOrderId/broadcast", isAuth, broadcastToDeliveryBoys);
orderRouter.post("/assignment/:assignmentId/accept", isAuth, acceptDelivery);
orderRouter.post("/shop-order/:shopOrderId/verify-otp", isAuth, verifyDeliveryOtp);
orderRouter.get("/:orderId", isAuth, getOrderById);

export default orderRouter;
