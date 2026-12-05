import React, { useContext, useEffect, useState } from 'react'
import Loading from '../../components/Loading'
import Title from '../../components/admin/Title'
import { dateFormat } from '../../lib/dateFormat'
import { AppContext } from '../../context/context'
import toast from 'react-hot-toast'

const ListShows = () => {
  const { backendUrl, currency, getToken, user } = useContext(AppContext)

  const [shows, setShows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const getAllShows = async () => {
      try {
        const token = await getToken()
        const response = await fetch(`${backendUrl}/api/admin/all-shows`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await response.json()
        if (data.success && Array.isArray(data.shows)) {
          setShows(data.shows)
        } else {
          toast.error(data.message || 'Failed to fetch shows')
        }
      } catch (error) {
        console.error('Error loading shows:', error)
        toast.error('Failed to fetch shows')
      } finally {
        setLoading(false)
      }
    }

    if (user) getAllShows()
  }, [backendUrl, getToken, user])

  return !loading ? (
    <div>
      <Title text1="List" text2="Shows" />
      <div className='max-w-4xl mt-6 overflow-x-auto'>
        <table className="w-full border-collapse rounded-md overflow-hidden text-nowrap">
          <thead>
            <tr className='bg-primary/20 text-left text-white'>
              <th className='p-2 font-medium pl-5'>Movie Name</th>
              <th className='p-2 font-medium'>Show Time</th>
              <th className='p-2 font-medium'>Total Bookings</th>
              <th className='p-2 font-medium'>Earnings</th>
            </tr>
          </thead>
          <tbody className='text-sm font-light'>
            {shows.length > 0 ? (
              shows.map((show) => {
                const bookedCount = Object.keys(show.occupiedSeats || {}).length
                return (
                  <tr key={show._id} className="border-b border-primary/10 bg-primary/5 even:bg-primary/10">
                    <td className="p-2 min-w-45 pl-5">{show.movie?.title || 'Unknown'}</td>
                    <td className="p-2">{dateFormat(show.showDateTime)}</td>
                    <td className="p-2">{bookedCount}</td>
                    <td className="p-2">{currency} {bookedCount * show.showPrice}</td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={4} className="p-4 text-center text-gray-400">No upcoming shows found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  ) : <Loading />
}

export default ListShows
