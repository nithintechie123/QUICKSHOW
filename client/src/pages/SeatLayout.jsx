import React, { useCallback, useContext, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { assets } from '../assets/assets'
import { AppContext } from '../context/context'
import Loading from '../components/Loading'
import { ArrowRightIcon, ClockIcon } from 'lucide-react'
import isoTimeFormat from '../lib/isoTimeFormat'
import BlurCircle from '../components/BlurCircle'
import toast from 'react-hot-toast'

const SeatLayout = () => {
  const groupRows = [["A", "B"], ["C", "D"], ["E", "F"], ["G", "H"], ["I", "J"]]

  const { id, date } = useParams()
  const [selectedSeats, setSelectedSeats] = useState([])
  const [selectedTime, setSelectedTime] = useState(null)
  const [occupiedSeats, setOccupiedSeats] = useState([])
  const [show, setShow] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const { backendUrl, currency, getToken, openPaymentModal, fetchUserBookings, user } = useContext(AppContext)
  const navigate = useNavigate()

  useEffect(() => {
    const getShow = async () => {
      setShow(null)
      setNotFound(false)
      setSelectedTime(null)
      setSelectedSeats([])
      setOccupiedSeats([])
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
        console.error('Failed to fetch show:', error)
        setNotFound(true)
      }
    }

    getShow()
  }, [backendUrl, id, date])

  const fetchOccupiedSeats = useCallback(async (showId) => {
    if (!showId) return
    try {
      const response = await fetch(`${backendUrl}/api/show/occupied-seats/${showId}`)
      const data = await response.json()
      if (data.success && Array.isArray(data.occupiedSeats)) {
        setOccupiedSeats(data.occupiedSeats)
      } else {
        setOccupiedSeats([])
      }
    } catch (error) {
      console.error('Failed to fetch occupied seats:', error)
      setOccupiedSeats([])
    }
  }, [backendUrl])

  useEffect(() => {
    setSelectedSeats([])
    if (selectedTime?.showId) {
      fetchOccupiedSeats(selectedTime.showId)
    } else {
      setOccupiedSeats([])
    }
  }, [fetchOccupiedSeats, selectedTime])

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast("Please select timing first")
    }
    if (occupiedSeats.includes(seatId)) {
      return toast.error("This seat is already booked")
    }
    if (!selectedSeats.includes(seatId) && selectedSeats.length >= 5) {
      return toast("You can only select 5 seats")
    }
    setSelectedSeats((prev) =>
      prev.includes(seatId) ? prev.filter((seat) => seat !== seatId) : [...prev, seatId]
    )
  }

  const renderSeats = (row, count = 9) => (
    <div key={row} className='flex gap-2 mt-2'>
      <div className='flex flex-wrap items-center justify-center gap-2'>
        {Array.from({ length: count }, (_, i) => {
          const seatId = `${row}-${i + 1}`
          const isOccupied = occupiedSeats.includes(seatId)
          const isSelected = selectedSeats.includes(seatId)
          return (
            <button
              key={seatId}
              disabled={isOccupied}
              onClick={() => handleSeatClick(seatId)}
              className={`h-8 w-8 rounded border border-primary/20 text-[11px] transition
                ${isOccupied
                  ? "bg-primary/40 text-white/50 cursor-not-allowed opacity-50"
                  : isSelected
                    ? "bg-primary text-white cursor-pointer"
                    : "hover:bg-primary/20 cursor-pointer"
                }`}
            >
              {seatId}
            </button>
          )
        })}
      </div>
    </div>
  )

  const handleCheckout = async () => {
    if (!selectedTime) return toast.error("Please select a timing")
    if (selectedSeats.length === 0) return toast.error("Please select at least one seat")
    if (!user) return toast.error("Please login to book tickets")

    setIsProcessing(true)
    try {
      const token = await getToken()
      const response = await fetch(`${backendUrl}/api/booking/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          showId: selectedTime.showId,
          bookedSeats: selectedSeats
        })
      })

      const data = await response.json()
      if (data.success && data.booking) {
        await fetchUserBookings()
        navigate("/my-bookings")
        openPaymentModal(data.booking)
      } else {
        toast.error(data.message || "Failed to create booking")
        await fetchOccupiedSeats(selectedTime.showId)
      }
    } catch (error) {
      console.error('Booking error:', error)
      toast.error("Error creating booking. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }

  if (notFound) {
    return (
      <div className='flex flex-col items-center justify-center h-screen gap-4'>
        <h1 className='text-2xl font-semibold'>Show not found</h1>
        <button
          onClick={() => navigate('/movies')}
          className='px-6 py-2 bg-primary hover:bg-primary-dull rounded-md text-sm cursor-pointer'
        >
          Browse Movies
        </button>
      </div>
    )
  }

  if (!show) return <Loading />

  const timingsForDate = show.dateTime[date] || []

  return (
    <div className='flex flex-col md:flex-row px-6 md:px-16 lg:px-40 py-30 md:pt-50'>
      {/* Available Timings */}
      <div className='w-60 bg-primary/10 border border-primary/20 rounded-lg py-10 h-max md:sticky md:top-30'>
        <p className='text-lg font-semibold px-6'>Available Timings</p>
        <div className='mt-5 space-y-1'>
          {timingsForDate.length > 0 ? (
            timingsForDate.map((item) => (
              <div
                key={item.showId}
                onClick={() => setSelectedTime(item)}
                className={`flex items-center gap-2 px-6 py-2 w-max rounded-r-md cursor-pointer transition 
                  ${selectedTime?.showId === item.showId ? "bg-primary text-white" : "hover:bg-primary/20"}`}
              >
                <ClockIcon className='w-4 h-4' />
                <p className='text-sm'>{isoTimeFormat(item.time)}</p>
              </div>
            ))
          ) : (
            <p className='text-sm text-gray-400 px-6'>No showtimes on {date}</p>
          )}
        </div>
      </div>

      {/* Seats Layout */}
      <div className='relative flex-1 flex flex-col items-center max-md:mt-16'>
        <BlurCircle top="-100px" left="-100px" />
        <BlurCircle bottom="0" right="0" />
        <h1 className='text-2xl font-semibold mb-4'>Select your seat</h1>
        <img src={assets.screenImage} alt="screen" />
        <p className='text-gray-400 text-sm mb-6'>SCREEN SIDE</p>
        <div className='flex flex-col items-center mt-10 text-xs text-gray-300'>
          <div className='grid grid-cols-2 md:grid-cols-1 gap-8 md:gap-2 mb-6'>
            {groupRows[0].map((row) => renderSeats(row))}
          </div>
          <div className='grid grid-cols-2 gap-11'>
            {groupRows.slice(1).map((group, idx) => (
              <div key={idx}>
                {group.map((row) => renderSeats(row))}
              </div>
            ))}
          </div>
        </div>

        {selectedTime && selectedSeats.length > 0 && (
          <p className='mt-8 text-sm text-gray-300'>
            Selected: <span className='text-white font-medium'>{selectedSeats.join(', ')}</span> • Total:{' '}
            <span className='text-primary font-semibold'>
              {currency}{(selectedSeats.length * selectedTime.showPrice).toFixed(2)}
            </span>
          </p>
        )}

        <button
          onClick={handleCheckout}
          disabled={isProcessing || timingsForDate.length === 0}
          className='flex items-center gap-1 mt-12 px-10 py-3 text-sm bg-primary hover:bg-primary-dull disabled:opacity-50 transition rounded-full font-medium cursor-pointer active:scale-95'
        >
          {isProcessing ? "Processing..." : "Proceed to Checkout"}
          <ArrowRightIcon strokeWidth={3} className='w-4 h-4' />
        </button>
      </div>
    </div>
  )
}

export default SeatLayout
