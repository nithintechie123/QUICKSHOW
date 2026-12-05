import React, { useContext, useEffect, useState } from 'react'
import { useNavigate, useParams } from "react-router-dom"
import BlurCircle from '../components/BlurCircle'
import { Heart, PlayCircleIcon, StarIcon, XIcon } from "lucide-react"
import ReactPlayer from 'react-player'
import timeFormat from '../lib/timeFormat'
import DateSelect from '../components/DateSelect'
import MovieCard from '../components/MovieCard'
import Loading from '../components/Loading'
import { AppContext } from '../context/context'
import toast from 'react-hot-toast'

const MovieDetails = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const { backendUrl, shows, favoriteMovies, toggleFavorite } = useContext(AppContext)

  const [show, setShow] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [showTrailer, setShowTrailer] = useState(false)

  useEffect(() => {
    const getShow = async () => {
      setShow(null)
      setNotFound(false)
      try {
        const response = await fetch(`${backendUrl}/api/show/${id}`)
        const data = await response.json()
        if (data.success && data.movie) {
          setShow({
            movie: data.movie,
            dateTime: data.dateTime || {}
          })
        } else {
          setNotFound(true)
        }
      } catch (error) {
        console.error('Error fetching movie details:', error)
        setNotFound(true)
      }
    }

    getShow()
  }, [backendUrl, id])

  if (notFound) {
    return (
      <div className='flex flex-col items-center justify-center h-screen gap-4'>
        <h1 className='text-2xl font-semibold'>Movie not found</h1>
        <button
          onClick={() => navigate('/movies')}
          className='px-6 py-2 bg-primary hover:bg-primary-dull rounded-md text-sm cursor-pointer'
        >
          Back to Movies
        </button>
      </div>
    )
  }

  if (!show) return <Loading />

  const isFavorite = favoriteMovies.some((movie) => movie._id === id)
  const relatedShows = shows.filter((movie) => movie._id !== id).slice(0, 4)

  const handleWatchTrailer = () => {
    if (show.movie.trailer_url) {
      setShowTrailer(true)
    } else {
      toast('Trailer is not available for this movie')
    }
  }

  return (
    <div className='px-6 md:px-16 lg:px-40 pt-30 md:pt-50'>
      <div className="flex flex-col md:flex-row gap-8 max-w-6xl mx-auto">
        <img
          src={show.movie.poster_path}
          alt={show.movie.title}
          className='max-md:mx-auto rounded-xl h-104 max-w-70 object-cover'
        />
        <div className='relative flex flex-col gap-3'>
          <BlurCircle top="100px" left="-100px" />
          <p className="text-primary">{(show.movie.original_language || 'en').toUpperCase()}</p>
          <h1 className='text-4xl font-semibold max-w-96 text-balance'>
            {show.movie.title}
          </h1>
          <div className='flex items-center gap-2 text-gray-300'>
            <StarIcon className="w-5 h-5 text-primary fill-primary" />
            {Number(show.movie.vote_average || 0).toFixed(1)} User Rating
          </div>
          <p className='text-gray-400 mt-2 text-sm leading-tight max-w-xl'>
            {show.movie.overview}
          </p>
          <p>
            {timeFormat(show.movie.runtime)} | {(show.movie.genres || []).map((genre) => genre.name).join(", ")} | {(show.movie.release_date || '').split("-")[0]}
          </p>
          <div className='flex items-center flex-wrap gap-4 mt-4'>
            <button
              onClick={handleWatchTrailer}
              className='flex items-center gap-2 px-7 py-3 text-sm bg-gray-800 hover:bg-gray-900 transition rounded-md font-medium cursor-pointer active:scale-95'
            >
              <PlayCircleIcon className='w-5 h-5' />
              Watch Trailer
            </button>
            <a
              href="#dateSelect"
              className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-md font-medium cursor-pointer active:scale-95'
            >
              Buy Tickets
            </a>
            <button
              onClick={() => toggleFavorite(id)}
              className='bg-gray-700 p-2.5 rounded-full transition cursor-pointer active:scale-95'
              aria-label="Toggle favorite"
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'fill-primary text-primary' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {showTrailer && show.movie.trailer_url && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4'>
          <div className='relative w-full max-w-4xl aspect-video bg-black rounded-xl overflow-hidden'>
            <button
              onClick={() => setShowTrailer(false)}
              className='absolute top-3 right-3 z-10 bg-black/70 p-2 rounded-full text-white hover:text-primary cursor-pointer'
            >
              <XIcon className='w-5 h-5' />
            </button>
            <ReactPlayer url={show.movie.trailer_url} playing controls width="100%" height="100%" />
          </div>
        </div>
      )}

      <p className='text-lg font-medium mt-20'>Your Favorite Cast</p>
      <div className='overflow-x-auto no-scrollbar mt-8 pb-4'>
        <div className='flex items-center gap-4 w-max px-4'>
          {(show.movie.casts || []).slice(0, 12).map((cast, index) => (
            <div key={index} className='flex flex-col items-center'>
              {cast.profile_path ? (
                <img
                  src={cast.profile_path}
                  alt={cast.name}
                  className='rounded-full h-20 md:h-20 aspect-square object-cover'
                />
              ) : (
                <div className='rounded-full h-20 w-20 bg-gray-800 flex items-center justify-center text-xs text-gray-400'>
                  N/A
                </div>
              )}
              <p className='font-medium text-xs mt-3'>{cast.name}</p>
            </div>
          ))}
        </div>
      </div>

      <DateSelect dateTime={show.dateTime} id={id} />

      {relatedShows.length > 0 && (
        <>
          <p className='text-lg font-medium mt-24 mb-8'>You May Also Like</p>
          <div className='flex flex-wrap max-sm:justify-center gap-8'>
            {relatedShows.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>
        </>
      )}

      <div className='flex justify-center mt-20'>
        <button
          onClick={() => { navigate("/movies"); scrollTo(0, 0) }}
          className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-md font-medium cursor-pointer'
        >
          Show more
        </button>
      </div>
    </div>
  )
}

export default MovieDetails
