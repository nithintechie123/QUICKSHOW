import React, { useContext } from 'react'
import { useSearchParams } from 'react-router-dom'
import MovieCard from '../components/MovieCard'
import BlurCircle from '../components/BlurCircle'
import Loading from '../components/Loading'
import { AppContext } from '../context/context'

const Movies = () => {
  const { shows, showsLoading } = useContext(AppContext)
  const [searchParams] = useSearchParams()
  const query = (searchParams.get('search') || '').trim().toLowerCase()

  const filteredShows = query
    ? shows.filter((movie) => movie.title?.toLowerCase().includes(query))
    : shows

  if (showsLoading) return <Loading />

  return filteredShows.length > 0 ? (
    <div className='relative my-40 mb-60 px-6 md:px-16 lg:px-40 xl:px-44 overflow-hidden min-h-[80vh]'>
      <h1 className="text-lg font-medium my-4">
        {query ? `Search results for "${searchParams.get('search')}"` : 'Now Showing'}
      </h1>
      <BlurCircle top="150px" left="0px" />
      <BlurCircle bottom="50px" right="50px" />
      <div className='flex flex-wrap max-sm:justify-center gap-8'>
        {filteredShows.map((movie) => (
          <MovieCard movie={movie} key={movie._id} />
        ))}
      </div>
    </div>
  ) : (
    <div className='flex flex-col items-center justify-center h-screen'>
      <h1 className="text-3xl font-bold text-center">No Movies Available</h1>
      {query && <p className='text-gray-400 mt-2 text-sm'>Try a different search term.</p>}
    </div>
  )
}

export default Movies
