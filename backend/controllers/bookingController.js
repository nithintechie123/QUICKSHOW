import Booking from "../models/Booking.js";
import Show from "../models/Show.js";

// Create a new pending booking
export const createBooking = async (req, res) => {
    try {
        const { showId, bookedSeats, amount } = req.body;
        const userId = req.auth.userId;

        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const show = await Show.findById(showId);
        if (!show) {
            return res.status(404).json({ success: false, message: "Show not found" });
        }

        // Check if any seats are already occupied
        for (const seat of bookedSeats) {
            if (show.occupiedSeats[seat]) {
                return res.status(400).json({ success: false, message: `Seat ${seat} is already booked` });
            }
        }

        const newBooking = await Booking.create({
            user: userId,
            show: showId,
            bookedSeats,
            amount,
            isPaid: false
        });

        res.status(201).json({ success: true, booking: newBooking });
    } catch (error) {
        console.error("Error creating booking:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Confirm payment and lock seats
export const confirmPayment = async (req, res) => {
    try {
        const { bookingId } = req.body;
        const userId = req.auth.userId;

        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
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

        // Update booking
        booking.isPaid = true;
        await booking.save();

        // Lock seats in the show
        const show = await Show.findById(booking.show);
        if (show) {
            const occupied = { ...show.occupiedSeats };
            booking.bookedSeats.forEach(seat => {
                occupied[seat] = userId;
            });
            show.occupiedSeats = occupied;
            await show.save();
        }

        res.json({ success: true, message: "Payment confirmed and seats locked", booking });
    } catch (error) {
        console.error("Error confirming payment:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get bookings for user
export const getUserBookings = async (req, res) => {
    try {
        const userId = req.auth.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const bookings = await Booking.find({ user: userId })
            .populate({
                path: 'show',
                populate: {
                    path: 'movie'
                }
            }).sort({ createdAt: -1 });

        res.json({ success: true, bookings });
    } catch (error) {
        console.error("Error fetching user bookings:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
