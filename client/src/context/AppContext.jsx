import React, { createContext, useState, useEffect } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { dummyShowsData, dummyDateTimeData, dummyBookingData } from '../assets/assets';

export const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
    const { getToken } = useAuth();
    const { user } = useUser();
    const [shows, setShows] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [currentBookingForPayment, setCurrentBookingForPayment] = useState(null);
    const backendUrl = "http://localhost:3000";

    const fetchShows = async () => {
        try {
            const response = await fetch(`${backendUrl}/api/show/now-playing`);
            const data = await response.json();
            if (data.success && data.movies) {
                // Here we would map the fetched movies with dates/times like dummy data does.
                // For this demo, let's just stick to our dummyShowsData structure but we could replace it
                setShows(dummyShowsData);
            } else {
                setShows(dummyShowsData);
            }
        } catch (error) {
            console.error("Backend fetch failed, using dummy data:", error);
            setShows(dummyShowsData);
        }
    };

    const fetchUserBookings = async () => {
        if (!user) return;
        try {
            const token = await getToken();
            const response = await fetch(`${backendUrl}/api/booking/user`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            if (data.success) {
                setBookings(data.bookings);
            } else {
                setBookings(dummyBookingData);
            }
        } catch (error) {
            console.error("Backend fetch bookings failed:", error);
            setBookings(dummyBookingData);
        }
    };

    useEffect(() => {
        fetchShows();
    }, []);

    useEffect(() => {
        if (user) {
            fetchUserBookings();
        }
    }, [user]);

    const openPaymentModal = (booking) => {
        setCurrentBookingForPayment(booking);
        setIsPaymentModalOpen(true);
    };

    const closePaymentModal = () => {
        setIsPaymentModalOpen(false);
        setTimeout(() => setCurrentBookingForPayment(null), 300); // Wait for transition
    };

    const value = {
        shows,
        bookings,
        fetchUserBookings,
        isPaymentModalOpen,
        openPaymentModal,
        closePaymentModal,
        currentBookingForPayment,
        backendUrl,
        getToken,
        user
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};
