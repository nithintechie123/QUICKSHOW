import { clerkClient, getAuth } from "@clerk/express";
import User from "../models/User.js";

const parseCsvEnv = (value) =>
    (value || "")
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);

export const isClerkAdmin = (clerkUser) => {
    if (!clerkUser) return false;

    if (
        clerkUser.privateMetadata?.role === "admin" ||
        clerkUser.publicMetadata?.role === "admin"
    ) {
        return true;
    }

    const adminIds = parseCsvEnv(process.env.ADMIN_USER_IDS);
    if (adminIds.includes(clerkUser.id.toLowerCase())) {
        return true;
    }

    const adminEmails = parseCsvEnv(process.env.ADMIN_EMAILS);
    const emails = (clerkUser.emailAddresses || []).map((e) =>
        e.emailAddress?.toLowerCase()
    );
    return emails.some((email) => email && adminEmails.includes(email));
};

export const ensureUserInDB = async (userId, existingClerkUser = null) => {
    const existing = await User.findById(userId).lean();
    if (existing) return existing;

    const clerkUser = existingClerkUser || (await clerkClient.users.getUser(userId));
    const primaryEmail =
        clerkUser.emailAddresses?.find(
            (e) => e.id === clerkUser.primaryEmailAddressId
        )?.emailAddress ||
        clerkUser.emailAddresses?.[0]?.emailAddress ||
        "";

    const fullName =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
        clerkUser.username ||
        "User";

    const userDoc = await User.findByIdAndUpdate(
        userId,
        {
            $setOnInsert: { _id: userId, favorites: [] },
            $set: {
                name: fullName,
                email: primaryEmail || `${userId}@unknown.local`,
                image: clerkUser.imageUrl || ""
            }
        },
        { upsert: true, new: true }
    ).lean();

    return userDoc;
};

export const protectUser = async (req, res, next) => {
    try {
        const { userId } = getAuth(req);
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        req.userId = userId;
        try {
            await ensureUserInDB(userId);
        } catch (syncError) {
            console.warn("Could not sync user from Clerk:", syncError.message);
        }
        return next();
    } catch (error) {
        console.error("Auth middleware error:", error);
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }
};

export const protectAdmin = async (req, res, next) => {
    try {
        const { userId } = getAuth(req);
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const clerkUser = await clerkClient.users.getUser(userId);
        if (!isClerkAdmin(clerkUser)) {
            return res.status(403).json({ success: false, message: "Not authorized" });
        }

        req.userId = userId;
        try {
            await ensureUserInDB(userId, clerkUser);
        } catch (syncError) {
            console.warn("Could not sync admin user from Clerk:", syncError.message);
        }
        return next();
    } catch (error) {
        console.error("Admin auth error:", error);
        return res.status(403).json({ success: false, message: "Not authorized" });
    }
};
