import express from "express";
import { getFavorites, updateFavorite } from "../controllers/userController.js";
import { protectUser } from "../middleware/auth.js";

const userRouter = express.Router();

userRouter.get("/favorites", protectUser, getFavorites);
userRouter.post("/update-favorite", protectUser, updateFavorite);

export default userRouter;
