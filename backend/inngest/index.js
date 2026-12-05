import { Inngest } from "inngest";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";

// Create a client to send and receive events
export const inngest = new Inngest({ id: "movie-ticket-booking" });

// Inngest function to save user data to database
const syncUserCreation = inngest.createFunction(
    { id: "sync-user-from-clerk" },
    { event: "clerk/user.created" },
    async ({ event }) => {
        const { id, first_name, last_name, email_addresses, image_url } = event.data;
        const email = email_addresses?.[0]?.email_address || `${id}@unknown.local`;
        const userData = {
            _id: id,
            email,
            name: [first_name, last_name].filter(Boolean).join(" ") || "User",
            image: image_url || ""
        };
        await User.findByIdAndUpdate(
            id,
            { $set: userData, $setOnInsert: { favorites: [] } },
            { upsert: true, new: true }
        );
    }
);

// Inngest function to delete user from database
const syncUserDeletion = inngest.createFunction(
    { id: "delete-user-with-clerk" },
    { event: "clerk/user.deleted" },
    async ({ event }) => {
        const { id } = event.data;
        await User.findByIdAndDelete(id);
    }
);

// Inngest function to update user data in database
const syncUserUpdation = inngest.createFunction(
    { id: "update-user-from-clerk" },
    { event: "clerk/user.updated" },
    async ({ event }) => {
        const { id, first_name, last_name, email_addresses, image_url } = event.data;
        const email = email_addresses?.[0]?.email_address || `${id}@unknown.local`;
        const userData = {
            _id: id,
            email,
            name: [first_name, last_name].filter(Boolean).join(" ") || "User",
            image: image_url || ""
        };
        await User.findByIdAndUpdate(
            id,
            { $set: userData, $setOnInsert: { favorites: [] } },
            { upsert: true }
        );
    }
);

// Release seats and delete unpaid booking after 10 minutes
const releaseSeatsAndDeleteBooking = inngest.createFunction(
    { id: "release-seats-delete-booking" },
    { event: "app/checkpayment" },
    async ({ event, step }) => {
        const tenMinutesLater = new Date(Date.now() + 10 * 60 * 1000);
        await step.sleepUntil("wait-for-10-minutes", tenMinutesLater);

        await step.run("check-payment-status", async () => {
            const { bookingId } = event.data;
            const booking = await Booking.findById(bookingId);
            if (!booking || booking.isPaid) return;

            const unsetFields = {};
            const filter = { _id: booking.show };
            booking.bookedSeats.forEach((seat) => {
                filter[`occupiedSeats.${seat}`] = booking.user;
                unsetFields[`occupiedSeats.${seat}`] = "";
            });

            await Show.updateOne(filter, { $unset: unsetFields });
            await Booking.findByIdAndDelete(booking._id);
        });
    }
);

export const functions = [
    syncUserCreation,
    syncUserDeletion,
    syncUserUpdation,
    releaseSeatsAndDeleteBooking
];
