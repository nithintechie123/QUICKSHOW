import React, { useContext, useEffect, useState } from 'react'
import Loading from '../../components/Loading'
import Title from '../../components/admin/Title'
import { CheckIcon, DeleteIcon, StarIcon } from 'lucide-react'
import { kConverter } from '../../lib/kConverter'
import { AppContext } from '../../context/context'
import toast from 'react-hot-toast'

const AddShows = () => {
  const { backendUrl, currency, getToken, fetchShows, user } = useContext(AppContext)

  const [nowPlayingMovies, setNowPlayingMovies] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedMovie, setSelectedMovie] = useState(null)
  const [dateTimeSelection, setDateTimeSelection] = useState({})
  const [dateTimeInput, setDateTimeInput] = useState("")
  const [showPrice, setShowPrice] = useState("")
  const [addingShow, setAddingShow] = useState(false)

  useEffect(() => {
    const fetchNowPlayingMovies = async () => {
      try {
        const token = await getToken()
        const response = await fetch(`${backendUrl}/api/show/now-playing`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await response.json()
        if (data.success && Array.isArray(data.movies)) {
          setNowPlayingMovies(data.movies)
        } else {
          toast.error(data.message || 'Failed to load TMDB movies')
        }
      } catch (error) {
        console.error('Failed to fetch now playing movies:', error)
        toast.error('Failed to load TMDB movies')
      } finally {
        setLoading(false)
      }
    }

    if (user) fetchNowPlayingMovies()
  }, [backendUrl, getToken, user])

  const handleDateTimeAdd = () => {
    if (!dateTimeInput) return
    const [date, time] = dateTimeInput.split("T")
    if (!date || !time) return

    setDateTimeSelection((prev) => {
      const times = prev[date] || []
      if (!times.includes(time)) {
        return { ...prev, [date]: [...times, time] }
      }
      return prev
    })
  }

  const handleRemoveTime = (date, time) => {
    setDateTimeSelection((prev) => {
      const filteredTimes = prev[date].filter((t) => t !== time)
      if (filteredTimes.length === 0) {
        const { [date]: _, ...rest } = prev
        return rest
      }
      return {
        ...prev,
        [date]: filteredTimes,
      }
    })
  }

  const handleSubmit = async () => {
    if (!selectedMovie) return toast.error("Please select a movie")
    if (!showPrice || Number(showPrice) <= 0) return toast.error("Please enter a valid show price")
    if (Object.keys(dateTimeSelection).length === 0) return toast.error("Please add at least one date and time")

    setAddingShow(true)
    try {
      const token = await getToken()
      const showsInput = Object.entries(dateTimeSelection).map(([date, time]) => ({ date, time }))

      const response = await fetch(`${backendUrl}/api/show/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          movieId: selectedMovie,
          showsInput,
          showPrice: Number(showPrice)
        })
      })

      const data = await response.json()
      if (data.success) {
        toast.success(data.message || 'Show added successfully')
        setSelectedMovie(null)
        setDateTimeSelection({})
        setDateTimeInput("")
        setShowPrice("")
        await fetchShows()
      } else {
        toast.error(data.message || 'Failed to add show')
      }
    } catch (error) {
      console.error('Error adding show:', error)
      toast.error('Failed to add show')
    } finally {
      setAddingShow(false)
    }
  }

  if (loading) return <Loading />

  return nowPlayingMovies.length > 0 ? (
    <>
      <Title text1="Add" text2="Shows" />
      <p className='mt-10 text-lg font-medium'>Now Playing Movies</p>
      <div className='overflow-x-auto pb-4'>
        <div className='group flex flex-wrap gap-4 mt-4 w-max'>
          {nowPlayingMovies.map((movie) => (
            <div
              key={movie.id}
              className='relative max-w-40 cursor-pointer group-hover:not-hover:opacity-40 hover:-translate-y-1 transition duration-300'
              onClick={() => setSelectedMovie(movie.id)}
            >
              <div className='relative rounded-lg overflow-hidden'>
                <img src={movie.poster_path} alt={movie.title} className='w-full object-cover brightness-90' />
                <div className='text-sm flex items-center justify-between p-2 bg-black/70 w-full absolute bottom-0 left-0'>
                  <p className='flex items-center gap-1 text-gray-400'>
                    <StarIcon className='w-4 h-4 text-primary fill-primary' />
                    {Number(movie.vote_average || 0).toFixed(1)}
                  </p>
                  <p className='text-gray-300'>{kConverter(movie.vote_count || 0)} Votes</p>
                </div>
              </div>
              {selectedMovie === movie.id && (
                <div className='absolute top-2 right-2 flex items-center justify-center bg-primary h-6 w-6 rounded'>
                  <CheckIcon className='w-4 h-4 text-white' strokeWidth={2.5} />
                </div>
              )}
              <p className='font-medium truncate mt-1'>{movie.title}</p>
              <p className="text-gray-400 text-sm">{movie.release_date}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Show Price Input */}
      <div className='mt-8'>
        <label className="block text-sm font-medium mb-2">Show Price</label>
        <div className="inline-flex items-center gap-2 border border-gray-600 px-3 py-2 rounded-md">
          <p className="text-gray-400 text-sm">{currency}</p>
          <input
            min={1}
            type="number"
            value={showPrice}
            onChange={(e) => setShowPrice(e.target.value)}
            placeholder='Enter show price'
            className="outline-none bg-transparent"
          />
        </div>
      </div>

      {/* Date & Time Selection */}
      <div className='mt-6'>
        <label className='block text-sm font-medium mb-2'>Select Date and Time</label>
        <div className="inline-flex gap-5 border border-gray-600 p-1 pl-3 rounded-lg">
          <input
            type="datetime-local"
            value={dateTimeInput}
            onChange={(e) => setDateTimeInput(e.target.value)}
            className="outline-none rounded-md bg-transparent"
          />
          <button
            type="button"
            onClick={handleDateTimeAdd}
            className="bg-primary/80 text-white px-3 py-2 text-sm rounded-lg hover:bg-primary cursor-pointer"
          >
            Add Time
          </button>
        </div>
      </div>

      {/* Selected Date & Time Display */}
      {Object.keys(dateTimeSelection).length > 0 && (
        <div className="mt-6">
          <h2 className='mb-2'>Selected Date-Time</h2>
          <ul className='space-y-3'>
            {Object.entries(dateTimeSelection).map(([date, times]) => (
              <li key={date}>
                <div className="font-medium">{date}</div>
                <div className="flex flex-wrap gap-2 mt-1 text-sm">
                  {times.map((time) => (
                    <div key={time} className="border border-primary px-2 py-1 flex items-center rounded">
                      <span>{time}</span>
                      <DeleteIcon
                        onClick={() => handleRemoveTime(date, time)}
                        width={15}
                        className='ml-2 text-red-500 hover:text-red-700 cursor-pointer'
                      />
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={addingShow}
        className="bg-primary text-white px-8 py-2 mt-6 rounded hover:bg-primary/90 disabled:opacity-50 transition-all cursor-pointer"
      >
        {addingShow ? 'Adding Show...' : 'Add Show'}
      </button>
    </>
  ) : (
    <div className='text-gray-400'>No movies returned from TMDB. Check your backend TMDB_API_KEY configuration.</div>
  )
}

export default AddShows
