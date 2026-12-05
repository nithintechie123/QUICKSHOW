import React, { useContext } from 'react'
import MovieCard from '../components/MovieCard'
import BlurCircle from '../components/BlurCircle'
import { AppContext } from '../context/context'
import { useClerk } from '@clerk/clerk-react'

const Favorite = () => {
  const { favoriteMovies, user } = useContext(AppContext)
  const { openSignIn } = useClerk()

  if (!user) {
    return (
      <div className='flex flex-col items-center justify-center h-screen gap-4 px-6 text-center'>
        <h1 className="text-2xl font-bold">Sign in to view your favorite movies</h1>
        <button
          onClick={() => openSignIn()}
          className='px-6 py-2 bg-primary hover:bg-primary-dull rounded-full text-sm font-medium cursor-pointer'
        >
          Login
        </button>
      </div>
    )
  }

  return favoriteMovies.length > 0 ? (
    <div className='relative my-40 mb-60 px-6 md:px-16 lg:px-40 xl:px-44 overflow-hidden min-h-[80vh]'>
      <h1 className="text-lg font-medium my-4">Your Favorite Movies</h1>
      <BlurCircle top="150px" left="0px" />
      <BlurCircle bottom="50px" right="50px" />
      <div className='flex flex-wrap max-sm:justify-center gap-8'>
        {favoriteMovies.map((movie) => (
          <MovieCard movie={movie} key={movie._id} />
        ))}
      </div>
    </div>
  ) : (
    <div className='flex flex-col items-center justify-center h-screen'>
      <h1 className="text-3xl font-bold text-center">No Favorite Movies Yet</h1>
      <p className='text-gray-400 mt-2 text-sm'>Tap the heart icon on any movie to save it here.</p>
    </div>
  )
}

export default Favorite
