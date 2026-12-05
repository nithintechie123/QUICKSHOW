import Movie from "../models/Movie.js";
import User from "../models/User.js";

// Toggle a movie in user's favorites
export const updateFavorite = async (req, res) => {
    try {
        const { movieId } = req.body;
        const userId = req.userId;

        if (!movieId) {
            return res.status(400).json({ success: false, message: "movieId is required" });
        }

        const movieExists = await Movie.exists({ _id: String(movieId) });
        if (!movieExists) {
            return res.status(404).json({ success: false, message: "Movie not found" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const movieIdStr = String(movieId);
        const alreadyFavorite = (user.favorites || []).includes(movieIdStr);

        if (alreadyFavorite) {
            user.favorites = user.favorites.filter((id) => id !== movieIdStr);
        } else {
            user.favorites.push(movieIdStr);
        }
        await user.save();

        const populatedUser = await User.findById(userId).populate("favorites").lean();
        return res.json({
            success: true,
            message: alreadyFavorite ? "Removed from favorites" : "Added to favorites",
            favorites: populatedUser?.favorites || []
        });
    } catch (error) {
        console.error("Error updating favorites:", error.message);
        return res.status(500).json({ success: false, message: "Failed to update favorites" });
    }
};

// Get user's favorite movies
export const getFavorites = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId).populate("favorites").lean();
        const movies = (user?.favorites || []).filter(Boolean);
        return res.json({ success: true, movies });
    } catch (error) {
        console.error("Error fetching favorites:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch favorites" });
    }
};
