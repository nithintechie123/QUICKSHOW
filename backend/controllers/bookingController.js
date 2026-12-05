import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import { inngest } from "../inngest/index.js";

const SEAT_PATTERN = /^[A-J]-[1-9]$/;

// Create a new pending booking and atomically reserve seats
export const createBooking = async (req, res) => {
    try {
        const { showId, bookedSeats } = req.body;
        const userId = req.userId;

        if (!showId || !mongoose.Types.ObjectId.isValid(showId)) {
            return res.status(400).json({ success: false, message: "Invalid showId" });
        }

        if (!Array.isArray(bookedSeats) || bookedSeats.length === 0) {
            return res.status(400).json({ success: false, message: "Please select at least one seat" });
        }

        const uniqueSeats = [...new Set(bookedSeats.map((s) => String(s).trim()))];
        if (uniqueSeats.length > 5) {
            return res.status(400).json({ success: false, message: "You can only select up to 5 seats" });
        }

        if (uniqueSeats.some((seat) => !SEAT_PATTERN.test(seat))) {
            return res.status(400).json({ success: false, message: "Invalid seat selection" });
        }

        const show = await Show.findById(showId);
        if (!show) {
            return res.status(404).json({ success: false, message: "Show not found" });
        }

        if (new Date(show.showDateTime) <= new Date()) {
            return res.status(400).json({ success: false, message: "This showtime has already started" });
        }

        // Atomically reserve seats only if none of them are already occupied
        const availabilityFilter = { _id: showId };
        const seatAssignments = {};
        for (const seat of uniqueSeats) {
            availabilityFilter[`occupiedSeats.${seat}`] = { $exists: false };
            seatAssignments[`occupiedSeats.${seat}`] = userId;
        }

        const updatedShow = await Show.findOneAndUpdate(
            availabilityFilter,
            { $set: seatAssignments },
            { new: true }
        );

        if (!updatedShow) {
            return res.status(409).json({
                success: false,
                message: "One or more selected seats are already booked"
            });
        }

        const amount = Number((updatedShow.showPrice * uniqueSeats.length).toFixed(2));

        let newBooking;
        try {
            newBooking = await Booking.create({
                user: userId,
                show: showId,
                bookedSeats: uniqueSeats,
                amount,
                isPaid: false
            });
        } catch (createError) {
            // Roll back reserved seats if booking creation fails
            const unsetFields = {};
            uniqueSeats.forEach((seat) => {
                unsetFields[`occupiedSeats.${seat}`] = "";
            });
            await Show.updateOne({ _id: showId }, { $unset: unsetFields });
            throw createError;
        }

        // Schedule automatic seat release if unpaid after 10 minutes
        try {
            await inngest.send({
                name: "app/checkpayment",
                data: { bookingId: newBooking._id.toString() }
            });
        } catch (inngestError) {
            console.warn("Inngest event dispatch skipped:", inngestError.message);
        }

        return res.status(201).json({ success: true, booking: newBooking });
    } catch (error) {
        console.error("Error creating booking:", error.message);
        return res.status(500).json({ success: false, message: "Failed to create booking" });
    }
};

// Confirm payment for a reserved booking
export const confirmPayment = async (req, res) => {
    try {
        const { bookingId, paymentMethod = "card" } = req.body;
        const userId = req.userId;

        if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({ success: false, message: "Invalid bookingId" });
        }

        if (!["card", "upi"].includes(paymentMethod)) {
            return res.status(400).json({ success: false, message: "Unsupported payment method" });
        }

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.user !== userId) {
            return res.status(403).json({ success: false, message: "Forbidden" });
        }

        if (booking.isPaid) {
            return res.status(400).json({ success: false, message: "Booking is already paid" });
        }

        // Verify seats are still held for this user (or unoccupied) and lock them atomically
        const seatFilter = { _id: booking.show };
        const seatSet = {};
        for (const seat of booking.bookedSeats) {
            seatFilter.$and = seatFilter.$and || [];
            seatFilter.$and.push({
                $or: [
                    { [`occupiedSeats.${seat}`]: userId },
                    { [`occupiedSeats.${seat}`]: { $exists: false } }
                ]
            });
            seatSet[`occupiedSeats.${seat}`] = userId;
        }

        const updatedShow = await Show.findOneAndUpdate(
            seatFilter,
            { $set: seatSet },
            { new: true }
        );

        if (!updatedShow) {
            return res.status(409).json({
                success: false,
                message: "Seats are no longer available for this booking"
            });
        }

        booking.isPaid = true;
        booking.paymentMethod = paymentMethod;
        booking.paidAt = new Date();
        await booking.save();

        return res.json({ success: true, message: "Payment confirmed and seats locked", booking });
    } catch (error) {
        console.error("Error confirming payment:", error.message);
        return res.status(500).json({ success: false, message: "Failed to confirm payment" });
    }
};

// Cancel an unpaid booking and release reserved seats
export const cancelBooking = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const userId = req.userId;

        if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({ success: false, message: "Invalid bookingId" });
        }

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.user !== userId) {
            return res.status(403).json({ success: false, message: "Forbidden" });
        }

        if (booking.isPaid) {
            return res.status(400).json({ success: false, message: "Paid bookings cannot be cancelled here" });
        }

        const filter = { _id: booking.show };
        const unsetFields = {};
        for (const seat of booking.bookedSeats) {
            filter[`occupiedSeats.${seat}`] = userId;
            unsetFields[`occupiedSeats.${seat}`] = "";
        }

        await Show.updateOne(filter, { $unset: unsetFields });
        await Booking.findByIdAndDelete(booking._id);

        return res.json({ success: true, message: "Booking cancelled and seats released" });
    } catch (error) {
        console.error("Error cancelling booking:", error.message);
        return res.status(500).json({ success: false, message: "Failed to cancel booking" });
    }
};

// Get bookings for authenticated user
export const getUserBookings = async (req, res) => {
    try {
        const userId = req.userId;
        const bookings = await Booking.find({ user: userId })
            .populate({
                path: "show",
                populate: { path: "movie" }
            })
            .sort({ createdAt: -1 })
            .lean();

        return res.json({ success: true, bookings });
    } catch (error) {
        console.error("Error fetching user bookings:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch bookings" });
    }
};
