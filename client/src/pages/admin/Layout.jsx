import React, { useContext } from 'react'
import AdminNavbar from '../../components/admin/AdminNavbar'
import AdminSidebar from '../../components/admin/AdminSidebar'
import { Outlet, useNavigate } from 'react-router-dom'
import { AppContext } from '../../context/context'
import Loading from '../../components/Loading'
import { useClerk } from '@clerk/clerk-react'

const Layout = () => {
  const { isAdmin, isAdminLoading, user } = useContext(AppContext)
  const { openSignIn } = useClerk()
  const navigate = useNavigate()

  if (isAdminLoading) return <Loading />

  if (!user) {
    return (
      <div className='min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center'>
        <h1 className='text-2xl font-semibold'>Sign in required</h1>
        <p className='text-gray-400 text-sm'>Please sign in with an admin account to access this panel.</p>
        <button
          onClick={() => openSignIn()}
          className='px-6 py-2 bg-primary hover:bg-primary-dull rounded-full text-sm font-medium cursor-pointer'
        >
          Login
        </button>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className='min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center'>
        <h1 className='text-2xl font-semibold'>Access Denied</h1>
        <p className='text-gray-400 text-sm'>Your account does not have admin privileges.</p>
        <button
          onClick={() => navigate('/')}
          className='px-6 py-2 bg-primary hover:bg-primary-dull rounded-full text-sm font-medium cursor-pointer'
        >
          Go Home
        </button>
      </div>
    )
  }

  return (
    <>
      <AdminNavbar />
      <div className='flex'>
        <AdminSidebar />
        <div className='flex-1 px-4 py-10 md:px-10 h-[calc(100vh-64px)] overflow-y-auto'>
          <Outlet />
        </div>
      </div>
    </>
  )
}

export default Layout
