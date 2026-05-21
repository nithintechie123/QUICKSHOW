import express from "express";
import { createBooking, confirmPayment, getUserBookings } from "../controllers/bookingController.js";
import { requireAuth } from '@clerk/express'; // clerk middleware for protected routes

const bookingRouter = express.Router();

bookingRouter.post("/create", requireAuth(), createBooking);
bookingRouter.post("/pay", requireAuth(), confirmPayment);
bookingRouter.get("/user", requireAuth(), getUserBookings);

export default bookingRouter;
