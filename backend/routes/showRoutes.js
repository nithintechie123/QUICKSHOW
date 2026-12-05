import express from "express";
import {
    addShow,
    getNowPlayingMovies,
    getOccupiedSeats,
    getShow,
    getShows
} from "../controllers/showController.js";
import { protectAdmin } from "../middleware/auth.js";

const showRouter = express.Router();

showRouter.get("/now-playing", protectAdmin, getNowPlayingMovies);
showRouter.post("/add", protectAdmin, addShow);
showRouter.get("/all", getShows);
showRouter.get("/occupied-seats/:showId", getOccupiedSeats);
showRouter.get("/:movieId", getShow);

export default showRouter;
