import axios from "axios";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/original";

const toTmdbImageUrl = (path) => (path ? `${TMDB_IMAGE_BASE}${path}` : "");

// API to get now playing movies from TMDB API (Admin)
export const getNowPlayingMovies = async (req, res) => {
    try {
        if (!process.env.TMDB_API_KEY) {
            return res.status(500).json({ success: false, message: "TMDB_API_KEY is not configured" });
        }

        const { data } = await axios.get("https://api.themoviedb.org/3/movie/now_playing", {
            headers: { Authorization: `Bearer ${process.env.TMDB_API_KEY}` }
        });

        const movies = (data.results || []).map((movie) => ({
            ...movie,
            poster_path: toTmdbImageUrl(movie.poster_path),
            backdrop_path: toTmdbImageUrl(movie.backdrop_path)
        }));

        return res.json({ success: true, movies });
    } catch (error) {
        console.error("Error fetching TMDB now playing:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch now playing movies" });
    }
};

// API to add a new show to the database (Admin)
export const addShow = async (req, res) => {
    try {
        const { movieId, showsInput, showPrice } = req.body;
        const parsedPrice = Number(showPrice);

        if (!movieId) {
            return res.status(400).json({ success: false, message: "movieId is required" });
        }
        if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
            return res.status(400).json({ success: false, message: "Valid showPrice (> 0) is required" });
        }
        if (!Array.isArray(showsInput) || showsInput.length === 0) {
            return res.status(400).json({ success: false, message: "At least one date and time is required" });
        }

        const movieIdStr = String(movieId);
        let movie = await Movie.findById(movieIdStr);

        if (!movie) {
            const headers = { Authorization: `Bearer ${process.env.TMDB_API_KEY}` };
            const [movieDetailsResponse, movieCreditsResponse, movieVideosResponse] = await Promise.all([
                axios.get(`https://api.themoviedb.org/3/movie/${movieIdStr}`, { headers }),
                axios.get(`https://api.themoviedb.org/3/movie/${movieIdStr}/credits`, { headers }),
                axios
                    .get(`https://api.themoviedb.org/3/movie/${movieIdStr}/videos`, { headers })
                    .catch(() => ({ data: { results: [] } }))
            ]);

            const movieApiData = movieDetailsResponse.data;
            const movieCreditsData = movieCreditsResponse.data;
            const videos = movieVideosResponse.data?.results || [];
            const trailer =
                videos.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
                videos.find((v) => v.site === "YouTube");

            const movieDetails = {
                _id: movieIdStr,
                title: movieApiData.title,
                overview: movieApiData.overview || "",
                poster_path: toTmdbImageUrl(movieApiData.poster_path),
                backdrop_path: toTmdbImageUrl(movieApiData.backdrop_path),
                genres: movieApiData.genres || [],
                casts: (movieCreditsData.cast || []).map((c) => ({
                    name: c.name,
                    profile_path: toTmdbImageUrl(c.profile_path)
                })),
                release_date: movieApiData.release_date || "",
                original_language: movieApiData.original_language || "en",
                tagline: movieApiData.tagline || "",
                vote_average: movieApiData.vote_average || 0,
                runtime: movieApiData.runtime || 0,
                trailer_url: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : ""
            };

            movie = await Movie.create(movieDetails);
        }

        const showsToCreate = [];
        for (const show of showsInput) {
            const showDate = show?.date;
            const times = Array.isArray(show?.time) ? show.time : [];
            if (!showDate || times.length === 0) continue;

            for (const time of times) {
                const dateTimeString = `${showDate}T${time}`;
                const parsedDate = new Date(dateTimeString);
                if (Number.isNaN(parsedDate.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid date/time: ${dateTimeString}`
                    });
                }
                showsToCreate.push({
                    movie: movieIdStr,
                    showDateTime: parsedDate,
                    showPrice: parsedPrice,
                    occupiedSeats: {}
                });
            }
        }

        if (showsToCreate.length === 0) {
            return res.status(400).json({ success: false, message: "No valid showtimes provided" });
        }

        await Show.insertMany(showsToCreate);
        return res.status(201).json({ success: true, message: "Show added successfully." });
    } catch (error) {
        console.error("Error adding show:", error.message);
        return res.status(500).json({ success: false, message: "Failed to add show" });
    }
};

// API to get all upcoming shows (unique movies) from database
export const getShows = async (req, res) => {
    try {
        const shows = await Show.find({ showDateTime: { $gte: new Date() } })
            .populate("movie")
            .sort({ showDateTime: 1 })
            .lean();

        const uniqueMoviesMap = new Map();
        for (const show of shows) {
            if (show.movie && !uniqueMoviesMap.has(show.movie._id)) {
                uniqueMoviesMap.set(show.movie._id, show.movie);
            }
        }

        return res.json({ success: true, shows: Array.from(uniqueMoviesMap.values()) });
    } catch (error) {
        console.error("Error fetching shows:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch shows" });
    }
};

// API to get a single movie and its upcoming showtimes grouped by date
export const getShow = async (req, res) => {
    try {
        const { movieId } = req.params;
        const movie = await Movie.findById(movieId).lean();
        if (!movie) {
            return res.status(404).json({ success: false, message: "Movie not found" });
        }

        const shows = await Show.find({
            movie: movieId,
            showDateTime: { $gte: new Date() }
        })
            .sort({ showDateTime: 1 })
            .lean();

        const dateTime = {};
        for (const show of shows) {
            const dt = new Date(show.showDateTime);
            const year = dt.getFullYear();
            const month = String(dt.getMonth() + 1).padStart(2, "0");
            const day = String(dt.getDate()).padStart(2, "0");
            const dateKey = `${year}-${month}-${day}`;

            if (!dateTime[dateKey]) {
                dateTime[dateKey] = [];
            }
            dateTime[dateKey].push({
                time: show.showDateTime,
                showId: show._id,
                showPrice: show.showPrice
            });
        }

        return res.json({ success: true, movie, dateTime });
    } catch (error) {
        console.error("Error fetching show details:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch show details" });
    }
};

// API to get occupied seats for a specific show
export const getOccupiedSeats = async (req, res) => {
    try {
        const { showId } = req.params;
        const show = await Show.findById(showId).lean();
        if (!show) {
            return res.status(404).json({ success: false, message: "Show not found" });
        }

        const occupiedSeats = Object.keys(show.occupiedSeats || {});
        return res.json({ success: true, occupiedSeats });
    } catch (error) {
        console.error("Error fetching occupied seats:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch occupied seats" });
    }
};
