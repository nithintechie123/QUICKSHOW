import React, { useContext, useEffect, useState } from 'react'
import Title from '../../components/admin/Title'
import Loading from '../../components/Loading'
import { dateFormat } from '../../lib/dateFormat'
import { AppContext } from '../../context/context'
import toast from 'react-hot-toast'

const ListBookings = () => {
  const { backendUrl, currency, getToken, user } = useContext(AppContext)

  const [bookings, setBookings] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const getAllBookings = async () => {
      try {
        const token = await getToken()
        const response = await fetch(`${backendUrl}/api/admin/all-bookings`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await response.json()
        if (data.success && Array.isArray(data.bookings)) {
          setBookings(data.bookings)
        } else {
          toast.error(data.message || 'Failed to fetch bookings')
        }
      } catch (error) {
        console.error('Error loading bookings:', error)
        toast.error('Failed to fetch bookings')
      } finally {
        setIsLoading(false)
      }
    }

    if (user) getAllBookings()
  }, [backendUrl, getToken, user])

  return !isLoading ? (
    <>
      <Title text1="List" text2="Bookings" />
      <div className='max-w-5xl mt-6 overflow-x-auto'>
        <table className='w-full border-collapse rounded-md overflow-hidden text-nowrap'>
          <thead>
            <tr className='bg-primary/20 text-left text-white'>
              <th className="p-2 font-medium pl-5">User Name</th>
              <th className="p-2 font-medium">Movie Name</th>
              <th className="p-2 font-medium">Show Time</th>
              <th className="p-2 font-medium">Seats</th>
              <th className="p-2 font-medium">Amount</th>
              <th className="p-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="text-sm font-light">
            {bookings.length > 0 ? (
              bookings.map((item) => (
                <tr key={item._id} className="border-b border-primary/20 bg-primary/5 even:bg-primary/10">
                  <td className="p-2 min-w-45 pl-5">{item.user?.name || 'Unknown User'}</td>
                  <td className="p-2">{item.show?.movie?.title || 'Unavailable'}</td>
                  <td className="p-2">{item.show?.showDateTime ? dateFormat(item.show.showDateTime) : 'N/A'}</td>
                  <td className="p-2">{(item.bookedSeats || []).join(", ")}</td>
                  <td className="p-2">{currency} {item.amount}</td>
                  <td className="p-2">
                    <span className={item.isPaid ? 'text-green-400' : 'text-yellow-400'}>
                      {item.isPaid ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="p-4 text-center text-gray-400">No bookings found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  ) : <Loading />
}

export default ListBookings
