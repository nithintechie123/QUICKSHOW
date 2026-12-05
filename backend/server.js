import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./configs/db.js";
import { clerkMiddleware } from "@clerk/express";
import { serve } from "inngest/express";
import { inngest, functions } from "./inngest/index.js";
import showRouter from "./routes/showRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import userRouter from "./routes/userRoutes.js";
import adminRouter from "./routes/adminRoutes.js";

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(cors());
app.use(clerkMiddleware());

// Health check
app.get("/", (req, res) => res.send("Server is running...!"));

// Ensure DB connection before handling API requests
app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        return next();
    } catch {
        return res.status(500).json({ success: false, message: "Database connection unavailable" });
    }
});

// API Routes
app.use("/api/inngest", serve({ client: inngest, functions }));
app.use("/api/show", showRouter);
app.use("/api/booking", bookingRouter);
app.use("/api/user", userRouter);
app.use("/api/admin", adminRouter);

if (!process.env.VERCEL) {
    app.listen(port, () =>
        console.log(`Server listening at http://localhost:${port} successfully!`)
    );
}

export default app;
