import React, { useCallback, useEffect, useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { AppContext } from './context';

export const AppContextProvider = ({ children }) => {
    const { getToken } = useAuth();
    const { user, isLoaded: isUserLoaded } = useUser();

    const [shows, setShows] = useState([]);
    const [showsLoading, setShowsLoading] = useState(true);
    const [bookings, setBookings] = useState([]);
    const [bookingsLoading, setBookingsLoading] = useState(false);
    const [favoriteMovies, setFavoriteMovies] = useState([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isAdminLoading, setIsAdminLoading] = useState(true);

    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [currentBookingForPayment, setCurrentBookingForPayment] = useState(null);

    const backendUrl = import.meta.env.VITE_BASE_URL || 'http://localhost:3000';
    const currency = import.meta.env.VITE_CURRENCY || '$';

    const fetchShows = useCallback(async () => {
        setShowsLoading(true);
        try {
            const response = await fetch(`${backendUrl}/api/show/all`);
            const data = await response.json();
            if (data.success && Array.isArray(data.shows)) {
                setShows(data.shows);
            } else {
                setShows([]);
            }
        } catch (error) {
            console.error('Failed to fetch shows:', error);
            setShows([]);
        } finally {
            setShowsLoading(false);
        }
    }, [backendUrl]);

    const fetchIsAdmin = useCallback(async () => {
        if (!isUserLoaded) return;
        if (!user) {
            setIsAdmin(false);
            setIsAdminLoading(false);
            return;
        }
        setIsAdminLoading(true);
        try {
            const token = await getToken();
            const response = await fetch(`${backendUrl}/api/admin/is-admin`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            setIsAdmin(Boolean(data.success && data.isAdmin));
        } catch (error) {
            console.error('Failed to check admin status:', error);
            setIsAdmin(false);
        } finally {
            setIsAdminLoading(false);
        }
    }, [backendUrl, getToken, isUserLoaded, user]);

    const fetchFavoriteMovies = useCallback(async () => {
        if (!user) {
            setFavoriteMovies([]);
            return;
        }
        try {
            const token = await getToken();
            const response = await fetch(`${backendUrl}/api/user/favorites`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (data.success && Array.isArray(data.movies)) {
                setFavoriteMovies(data.movies);
            }
        } catch (error) {
            console.error('Failed to fetch favorites:', error);
        }
    }, [backendUrl, getToken, user]);

    const toggleFavorite = async (movieId) => {
        if (!user) {
            toast.error('Please login to manage favorites');
            return false;
        }
        try {
            const token = await getToken();
            const response = await fetch(`${backendUrl}/api/user/update-favorite`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ movieId })
            });
            const data = await response.json();
            if (data.success) {
                setFavoriteMovies(data.favorites || []);
                toast.success(data.message);
                return true;
            }
            toast.error(data.message || 'Could not update favorite');
            return false;
        } catch (error) {
            console.error('Failed to toggle favorite:', error);
            toast.error('Failed to update favorite');
            return false;
        }
    };

    const fetchUserBookings = useCallback(async () => {
        if (!user) {
            setBookings([]);
            setBookingsLoading(false);
            return;
        }
        setBookingsLoading(true);
        try {
            const token = await getToken();
            const response = await fetch(`${backendUrl}/api/booking/user`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (data.success && Array.isArray(data.bookings)) {
                setBookings(data.bookings);
            } else {
                setBookings([]);
            }
        } catch (error) {
            console.error('Backend fetch bookings failed:', error);
            setBookings([]);
        } finally {
            setBookingsLoading(false);
        }
    }, [backendUrl, getToken, user]);

    const cancelBooking = async (bookingId) => {
        try {
            const token = await getToken();
            const response = await fetch(`${backendUrl}/api/booking/${bookingId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (data.success) {
                toast.success(data.message || 'Booking cancelled');
                await fetchUserBookings();
                return true;
            }
            toast.error(data.message || 'Failed to cancel booking');
            return false;
        } catch (error) {
            console.error('Failed to cancel booking:', error);
            toast.error('Failed to cancel booking');
            return false;
        }
    };

    useEffect(() => {
        fetchShows();
    }, [fetchShows]);

    useEffect(() => {
        if (!isUserLoaded) return;
        fetchIsAdmin();
        if (user) {
            fetchUserBookings();
            fetchFavoriteMovies();
        } else {
            setBookings([]);
            setFavoriteMovies([]);
        }
    }, [fetchFavoriteMovies, fetchIsAdmin, fetchUserBookings, isUserLoaded, user]);

    const openPaymentModal = (booking) => {
        setCurrentBookingForPayment(booking);
        setIsPaymentModalOpen(true);
    };

    const closePaymentModal = () => {
        setIsPaymentModalOpen(false);
        setTimeout(() => setCurrentBookingForPayment(null), 300);
    };

    const value = {
        shows,
        showsLoading,
        fetchShows,
        bookings,
        bookingsLoading,
        fetchUserBookings,
        cancelBooking,
        favoriteMovies,
        fetchFavoriteMovies,
        toggleFavorite,
        isAdmin,
        isAdminLoading,
        isPaymentModalOpen,
        openPaymentModal,
        closePaymentModal,
        currentBookingForPayment,
        backendUrl,
        currency,
        getToken,
        user
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};
