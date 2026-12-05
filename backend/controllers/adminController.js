import { clerkClient } from "@clerk/express";
import { isClerkAdmin } from "../middleware/auth.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import User from "../models/User.js";

// Check whether authenticated user is an admin
export const isAdmin = async (req, res) => {
    try {
        const clerkUser = await clerkClient.users.getUser(req.userId);
        return res.json({ success: true, isAdmin: isClerkAdmin(clerkUser) });
    } catch (error) {
        console.error("Error checking admin status:", error.message);
        return res.json({ success: true, isAdmin: false });
    }
};

// Get dashboard metrics and active shows
export const getDashboardData = async (req, res) => {
    try {
        const [paidBookings, activeShows, totalUser] = await Promise.all([
            Booking.find({ isPaid: true }).select("amount").lean(),
            Show.find({ showDateTime: { $gte: new Date() } })
                .populate("movie")
                .sort({ showDateTime: 1 })
                .lean(),
            User.countDocuments()
        ]);

        const totalRevenue = paidBookings.reduce((acc, booking) => acc + (booking.amount || 0), 0);

        return res.json({
            success: true,
            dashboardData: {
                totalBookings: paidBookings.length,
                totalRevenue,
                activeShows: activeShows.filter((show) => show.movie),
                totalUser
            }
        });
    } catch (error) {
        console.error("Error fetching dashboard data:", error.message);
        return res.status(500).json({ success: false, message: "Failed to load dashboard data" });
    }
};

// Get all upcoming shows for admin
export const getAllShows = async (req, res) => {
    try {
        const shows = await Show.find({ showDateTime: { $gte: new Date() } })
            .populate("movie")
            .sort({ showDateTime: 1 })
            .lean();

        return res.json({ success: true, shows: shows.filter((show) => show.movie) });
    } catch (error) {
        console.error("Error fetching all shows:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch shows" });
    }
};

// Get all bookings for admin
export const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({})
            .populate("user")
            .populate({
                path: "show",
                populate: { path: "movie" }
            })
            .sort({ createdAt: -1 })
            .lean();

        return res.json({ success: true, bookings });
    } catch (error) {
        console.error("Error fetching all bookings:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch bookings" });
    }
};
