import axios from "axios";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";


//API to get now playing movies from TMDB API
export const getNowPlayingMovies=async(req,res)=>{
    try{
        const {data}=await axios.get("https://api.themoviedb.org/3/movie/now_playing",{
          headers:{Authorization:`Bearer ${process.env.TMDB_API_KEY}`}  
        })

        const movies=data.results.map(movie => ({
            ...movie,
            poster_path: movie.poster_path ? `https://image.tmdb.org/t/p/original${movie.poster_path}` : "",
            backdrop_path: movie.backdrop_path ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}` : ""
        }));
        res.json({success:true,movies:movies})
    }catch(error){
        console.error(error);
        res.json({success:false,message:error.message})
    }
}

//API to add a new show to the database

export const addShow=async (req,res)=>{
    try{
        const {movieId ,showsInput,showPrice}=req.body;
        let movie=await Movie.findById(movieId);

        if(!movie){
            //Fetch movie details and credits from TMDB API
            const [movieDetailsResponse,movieCreditsResponse]=await Promise.all([
                axios.get(`https://api.themoviedb.org/3/movie/${movieId}`,
                    {headers:{Authorization:`Bearer ${process.env.TMDB_API_KEY}`}}),
                axios.get(`https://api.themoviedb.org/3/movie/${movieId}/credits`,
                    {headers:{Authorization:`Bearer ${process.env.TMDB_API_KEY}`}})
            ]);

            const movieApiData=movieDetailsResponse.data;
            const movieCreditsData=movieCreditsResponse.data;

            console.log(movieApiData)

            const movieDetails={
                _id:movieId,
                title:movieApiData.title,
                overview:movieApiData.overview,
                poster_path: `https://image.tmdb.org/t/p/original${movieApiData.poster_path}`,
                backdrop_path: `https://image.tmdb.org/t/p/original${movieApiData.backdrop_path}`,
                genres:movieApiData.genres,
                casts: (movieCreditsData.cast || []).map(c => ({
                    name: c.name,
                    profile_path: c.profile_path ? `https://image.tmdb.org/t/p/original${c.profile_path}` : ""
                })),
                release_date:movieApiData.release_date,
                original_language:movieApiData.original_language,
                tagline:movieApiData.tagline || "",
                vote_average:movieApiData.vote_average,
                runtime:movieApiData.runtime,
            }
            
            //Add movie to the database
            movie=await Movie.create(movieDetails);
        }

        const showsToCreate=[]
        showsInput.forEach(show=>{
            const showDate=show.date;
            show.time.forEach((time)=>{
                const dateTimeString=`${showDate}T${time}`;
                showsToCreate.push({
                    movie:movieId,
                    showDateTime:new Date(dateTimeString),
                    showPrice,
                    occupiedSeats:{}
                })
            })
        });

        if(showsToCreate.length>0){
            await Show.insertMany(showsToCreate);
        }

        res.json({success:true,message:"Show Added Successfully."})

    }catch(error){
        console.log(error);
        res.json({success:false,message:error.message})
    }
}