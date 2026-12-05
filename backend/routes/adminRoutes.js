import express from "express";
import {
    getAllBookings,
    getAllShows,
    getDashboardData,
    isAdmin
} from "../controllers/adminController.js";
import { protectAdmin, protectUser } from "../middleware/auth.js";

const adminRouter = express.Router();

adminRouter.get("/is-admin", protectUser, isAdmin);
adminRouter.get("/dashboard", protectAdmin, getDashboardData);
adminRouter.get("/all-shows", protectAdmin, getAllShows);
adminRouter.get("/all-bookings", protectAdmin, getAllBookings);

export default adminRouter;
