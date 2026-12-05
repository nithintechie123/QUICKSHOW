import express from "express";
import {
    cancelBooking,
    confirmPayment,
    createBooking,
    getUserBookings
} from "../controllers/bookingController.js";
import { protectUser } from "../middleware/auth.js";

const bookingRouter = express.Router();

bookingRouter.post("/create", protectUser, createBooking);
bookingRouter.post("/pay", protectUser, confirmPayment);
bookingRouter.delete("/:bookingId", protectUser, cancelBooking);
bookingRouter.get("/user", protectUser, getUserBookings);

export default bookingRouter;
