import express from "express";
import { getCurrentUser, updateUserLocation } from "../controllers/user.controllers.js";
import isAuth from "../middlewares/isAuth.js";

const userRouter = express.Router();
userRouter.get("/me", isAuth, getCurrentUser);
userRouter.put("/location", isAuth, updateUserLocation);

export default userRouter;
