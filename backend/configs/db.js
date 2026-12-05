import mongoose from "mongoose";

let cachedConnection = globalThis.__mongooseConnection || null;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI environment variable is not defined");
    }

    if (!cachedConnection) {
        mongoose.connection.on("connected", () => console.log("Database Connected"));
        cachedConnection = mongoose.connect(process.env.MONGODB_URI, {
            dbName: "quickshow",
        });
        globalThis.__mongooseConnection = cachedConnection;
    }

    try {
        await cachedConnection;
        return mongoose.connection;
    } catch (error) {
        cachedConnection = null;
        globalThis.__mongooseConnection = null;
        console.error("Database connection failed:", error.message);
        throw error;
    }
};

export default connectDB;
