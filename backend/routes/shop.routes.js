import express from "express";
import { createEditShop, getMyShop, getShopByCity } from "../controllers/shop.controllers.js";
import isAuth from "../middlewares/isAuth.js";
import upload from "../middlewares/multer.js";

const shopRouter = express.Router();

shopRouter.post("/", isAuth, upload.single("image"), createEditShop);
shopRouter.get("/my", isAuth, getMyShop);
shopRouter.get("/city/:city", getShopByCity);

export default shopRouter;
