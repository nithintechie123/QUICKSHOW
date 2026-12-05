import React, { useContext, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { assets } from '../assets/assets'
import { MenuIcon, SearchIcon, TicketPlus, XIcon } from 'lucide-react'
import { useClerk, UserButton, useUser } from "@clerk/clerk-react"
import { AppContext } from '../context/context'

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { user } = useUser()
  const { openSignIn } = useClerk()
  const { isAdmin } = useContext(AppContext)
  const navigate = useNavigate()

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    navigate(trimmed ? `/movies?search=${encodeURIComponent(trimmed)}` : '/movies')
    setShowSearch(false)
    setIsOpen(false)
    scrollTo(0, 0)
  }

  return (
    <div className='fixed top-0 left-0 z-50 w-full flex items-center justify-between px-6 md:px-16 lg:px-36 py-5'>
      <Link to="/" className='max-md:flex-1'>
        <img src={assets.logo} alt="QuickShow" className='w-36 h-auto' />
      </Link>
      <div className={`max-md:absolute max-md:top-0 max-md:left-0 max-md:font-medium
      max-md:text-lg z-50 flex flex-col md:flex-row items-center
      max-md:justify-center gap-8 md:px-8 py-3 max-md:h-screen
      md:rounded-full backdrop-blur bg-black/70 md:bg-white/10 md:border
      border-gray-300/20 overflow-hidden transition-[width] duration-300
      ${isOpen ? "max-md:w-full" : "max-md:w-0"}`}>

        <XIcon className='md:hidden absolute top-6 right-6 w-6 h-6 cursor-pointer' onClick={() => setIsOpen(false)} />

        <Link onClick={() => { scrollTo(0, 0); setIsOpen(false) }} to="/">Home</Link>
        <Link onClick={() => { scrollTo(0, 0); setIsOpen(false) }} to="/movies">Movies</Link>
        <a onClick={() => setIsOpen(false)} href="/#trailers">Trailers</a>
        <Link onClick={() => { scrollTo(0, 0); setIsOpen(false) }} to="/favorite">Favorites</Link>
        {isAdmin && (
          <Link onClick={() => { scrollTo(0, 0); setIsOpen(false) }} to="/admin" className='text-primary'>
            Admin
          </Link>
        )}
      </div>
      <div className='flex items-center gap-4 md:gap-8'>
        {showSearch ? (
          <form onSubmit={handleSearchSubmit} className='hidden md:flex items-center bg-white/10 border border-gray-300/20 rounded-full px-3 py-1'>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies..."
              autoFocus
              className='bg-transparent text-sm outline-none w-36 text-white placeholder:text-gray-400'
            />
            <button type="button" onClick={() => setShowSearch(false)} className='text-gray-400 hover:text-white ml-1 cursor-pointer'>
              <XIcon className='w-4 h-4' />
            </button>
          </form>
        ) : (
          <SearchIcon onClick={() => setShowSearch(true)} className='max-md:hidden w-6 h-6 cursor-pointer' />
        )}
        {!user ? (
          <button onClick={() => openSignIn()} className='px-4 py-1 sm:px-7 sm:py-2 bg-primary
          hover:bg-primary-dull transition rounded-full font-medium cursor-pointer'>
            Login
          </button>
        ) : (
          <UserButton>
            <UserButton.MenuItems>
              <UserButton.Action label="My Bookings" labelIcon={<TicketPlus width={15} />} onClick={() => navigate("/my-bookings")} />
            </UserButton.MenuItems>
          </UserButton>
        )}
      </div>
      <MenuIcon className='max-md:ml-4 md:hidden w-8 h-8 cursor-pointer' onClick={() => setIsOpen(true)} />
    </div>
  )
}

export default Navbar
