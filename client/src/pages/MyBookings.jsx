import React, { useContext } from 'react'
import { AppContext } from '../context/context'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'
import timeFormat from '../lib/timeFormat'
import { dateFormat } from '../lib/dateFormat'
import { useClerk } from '@clerk/clerk-react'

const MyBookings = () => {
  const { bookings, bookingsLoading, openPaymentModal, cancelBooking, currency, user } = useContext(AppContext)
  const { openSignIn } = useClerk()

  if (!user) {
    return (
      <div className='flex flex-col items-center justify-center h-screen gap-4 px-6 text-center'>
        <h1 className='text-2xl font-semibold'>Sign in to view your bookings</h1>
        <button
          onClick={() => openSignIn()}
          className='px-6 py-2 bg-primary hover:bg-primary-dull rounded-full text-sm font-medium cursor-pointer'
        >
          Login
        </button>
      </div>
    )
  }

  if (bookingsLoading) return <Loading />

  return (
    <div className='relative px-6 md:px-16 lg:px-40 pt-30 md:pt-40 min-h-[80vh]'>
      <BlurCircle top="100px" left="100px" />
      <div>
        <BlurCircle bottom="0px" left="600px" />
      </div>
      <h1 className='text-lg font-semibold mb-4'>My Bookings</h1>
      {bookings.length === 0 ? (
        <p className='text-gray-400 mt-6'>You have no bookings yet.</p>
      ) : (
        bookings.map((item) => {
          const movie = item.show?.movie
          return (
            <div
              key={item._id}
              className='flex flex-col md:flex-row justify-between bg-primary/8 border border-primary/20 rounded-lg mt-4 p-2 max-w-3xl'
            >
              <div className='flex flex-col md:flex-row'>
                {movie?.poster_path && (
                  <img
                    src={movie.poster_path}
                    alt={movie.title || 'Movie'}
                    className='md:max-w-45 aspect-video h-auto object-cover object-bottom rounded'
                  />
                )}
                <div className='flex flex-col p-4'>
                  <p className='text-lg font-semibold'>{movie?.title || 'Show Unavailable'}</p>
                  {movie?.runtime && (
                    <p className='text-gray-400 text-sm'>{timeFormat(movie.runtime)}</p>
                  )}
                  {item.show?.showDateTime && (
                    <p className='text-gray-400 text-sm mt-auto'>{dateFormat(item.show.showDateTime)}</p>
                  )}
                </div>
              </div>
              <div className='flex flex-col md:items-end md:text-right justify-between p-4'>
                <div className='flex items-center gap-3'>
                  <p className='text-2xl font-semibold mb-3'>{currency}{item.amount}</p>
                  {item.isPaid ? (
                    <span className='bg-green-500/20 text-green-400 px-3 py-1 mb-3 text-xs rounded-full font-medium'>
                      Paid
                    </span>
                  ) : (
                    <>
                      <button
                        onClick={() => openPaymentModal(item)}
                        className='bg-primary hover:bg-primary-dull px-4 py-1.5 mb-3 text-sm rounded-full font-medium cursor-pointer'
                      >
                        Pay Now
                      </button>
                      <button
                        onClick={() => cancelBooking(item._id)}
                        className='bg-gray-800 hover:bg-gray-700 px-3 py-1.5 mb-3 text-xs rounded-full text-gray-300 cursor-pointer'
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
                <div className='text-sm'>
                  <p><span className='text-gray-400'>Total Tickets: </span>{item.bookedSeats.length}</p>
                  <p><span className='text-gray-400'>Seat Number: </span>{item.bookedSeats.join(', ')}</p>
                </div>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}

export default MyBookings
