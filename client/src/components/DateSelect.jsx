import React, { useRef, useState } from 'react'
import BlurCircle from './BlurCircle'
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const DateSelect = ({ dateTime = {}, id }) => {
  const navigate = useNavigate()
  const [selected, setSelected] = useState(null)
  const scrollContainerRef = useRef(null)

  const dates = Object.keys(dateTime)

  const onBookHandler = () => {
    if (!selected) {
      return toast("Please select a date")
    }
    navigate(`/movies/${id}/${selected}`)
    scrollTo(0, 0)
  }

  const scrollDates = (direction) => {
    if (!scrollContainerRef.current) return
    scrollContainerRef.current.scrollBy({
      left: direction === 'left' ? -200 : 200,
      behavior: 'smooth'
    })
  }

  return (
    <div id="dateSelect" className='pt-30'>
      <div className='flex flex-col md:flex-row items-center justify-between
        gap-10 relative p-8 bg-primary/10 border border-primary/20 rounded-lg'>
        <BlurCircle top="-100px" left="-100px" />
        <BlurCircle top="100px" right="0px" />
        <div>
          <p className='text-lg font-semibold'>Choose Date</p>
          {dates.length > 0 ? (
            <div className='flex items-center gap-4 text-sm mt-5'>
              <ChevronLeftIcon
                onClick={() => scrollDates('left')}
                width={28}
                className='cursor-pointer hover:text-primary shrink-0'
              />
              <span
                ref={scrollContainerRef}
                className='grid grid-cols-3 md:flex md:max-w-lg overflow-x-auto no-scrollbar gap-4'
              >
                {dates.map((date) => {
                  const localDate = new Date(`${date}T00:00:00`)
                  return (
                    <button
                      onClick={() => setSelected(date)}
                      key={date}
                      className={`flex flex-col items-center justify-center h-14 w-14 aspect-square rounded cursor-pointer shrink-0
                        ${selected === date ? "bg-primary text-white" : "border border-primary/70"}`}
                    >
                      <span>{localDate.getDate()}</span>
                      <span>{localDate.toLocaleDateString("en-US", { month: "short" })}</span>
                    </button>
                  )
                })}
              </span>
              <ChevronRightIcon
                onClick={() => scrollDates('right')}
                width={28}
                className='cursor-pointer hover:text-primary shrink-0'
              />
            </div>
          ) : (
            <p className='text-sm text-gray-400 mt-4'>No upcoming dates available for this movie.</p>
          )}
        </div>
        <button
          onClick={onBookHandler}
          disabled={dates.length === 0}
          className='bg-primary text-white px-8 py-2 mt-6 rounded hover:bg-primary/90 disabled:opacity-50 transition-all cursor-pointer'
        >
          Book Now
        </button>
      </div>
    </div>
  )
}

export default DateSelect
