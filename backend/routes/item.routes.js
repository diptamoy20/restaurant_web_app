import express from "express";
import {
  addItem,
  editItem,
  getItemById,
  deleteItem,
  getItemsByCity,
  getItemsByShop,
} from "../controllers/item.controllers.js";
import isAuth from "../middlewares/isAuth.js";
import upload from "../middlewares/multer.js";

const itemRouter = express.Router();

itemRouter.get("/city/:city", getItemsByCity);
itemRouter.get("/shop/:shopId", getItemsByShop);
itemRouter.post("/", isAuth, upload.single("image"), addItem);
itemRouter.put("/:itemId", isAuth, upload.single("image"), editItem);
itemRouter.get("/:itemId", getItemById);
itemRouter.delete("/:itemId", isAuth, deleteItem);

export default itemRouter;
