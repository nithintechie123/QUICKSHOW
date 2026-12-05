import React, { useState, useContext } from 'react';
import { XIcon, CheckCircleIcon, CreditCardIcon, QrCodeIcon } from 'lucide-react';
import { AppContext } from '../context/context';
import toast from 'react-hot-toast';

const PaymentModal = () => {
    const {
        isPaymentModalOpen,
        closePaymentModal,
        currentBookingForPayment,
        backendUrl,
        currency,
        getToken,
        fetchUserBookings
    } = useContext(AppContext);

    const [activeTab, setActiveTab] = useState('card');
    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvv, setCvv] = useState('');
    const [name, setName] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    if (!isPaymentModalOpen) return null;

    const resetAndClose = () => {
        setCardNumber('');
        setExpiry('');
        setCvv('');
        setName('');
        setIsProcessing(false);
        setIsSuccess(false);
        closePaymentModal();
    };

    const validateCardInputs = () => {
        const digits = cardNumber.replace(/\s+/g, '');
        if (!/^\d{16}$/.test(digits)) {
            toast.error('Please enter a valid 16-digit card number');
            return false;
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
            toast.error('Please enter expiry in MM/YY format');
            return false;
        }
        if (!/^\d{3,4}$/.test(cvv)) {
            toast.error('Please enter a valid CVV');
            return false;
        }
        if (!name.trim()) {
            toast.error('Please enter cardholder name');
            return false;
        }
        return true;
    };

    const handlePayment = async () => {
        if (!currentBookingForPayment) return;
        if (activeTab === 'card' && !validateCardInputs()) return;

        setIsProcessing(true);

        try {
            const token = await getToken();
            const response = await fetch(`${backendUrl}/api/booking/pay`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    bookingId: currentBookingForPayment._id,
                    paymentMethod: activeTab
                })
            });

            const data = await response.json();

            if (data.success) {
                setIsProcessing(false);
                setIsSuccess(true);
                toast.success('Payment Successful!');
                await fetchUserBookings();
                setTimeout(() => {
                    resetAndClose();
                }, 1500);
            } else {
                setIsProcessing(false);
                toast.error(data.message || 'Payment Failed');
            }
        } catch (error) {
            console.error('Payment error:', error);
            setIsProcessing(false);
            toast.error('An error occurred during payment');
        }
    };

    const formatCardNumber = (value) => {
        const digits = value.replace(/\D/g, '').slice(0, 16);
        return digits.replace(/(.{4})/g, '$1 ').trim();
    };

    const formatExpiry = (value) => {
        const digits = value.replace(/\D/g, '').slice(0, 4);
        if (digits.length >= 3) {
            return `${digits.slice(0, 2)}/${digits.slice(2)}`;
        }
        return digits;
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity">
            <div className="relative w-full max-w-md bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl p-6 overflow-hidden">
                <button onClick={resetAndClose} className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer">
                    <XIcon className="w-6 h-6" />
                </button>

                <h2 className="text-2xl font-semibold mb-6">Complete Payment</h2>

                {isSuccess ? (
                    <div className="flex flex-col items-center justify-center py-10">
                        <CheckCircleIcon className="w-20 h-20 text-green-500 mb-4 animate-bounce" />
                        <h3 className="text-xl font-medium text-white">Payment Successful!</h3>
                        <p className="text-gray-400 mt-2">Your seats are confirmed.</p>
                    </div>
                ) : (
                    <>
                        <div className="flex gap-4 mb-6">
                            <button
                                onClick={() => setActiveTab('card')}
                                className={`flex-1 py-2 flex justify-center items-center gap-2 rounded-lg font-medium transition cursor-pointer ${activeTab === 'card' ? 'bg-primary text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                            >
                                <CreditCardIcon className="w-5 h-5" /> Card
                            </button>
                            <button
                                onClick={() => setActiveTab('upi')}
                                className={`flex-1 py-2 flex justify-center items-center gap-2 rounded-lg font-medium transition cursor-pointer ${activeTab === 'upi' ? 'bg-primary text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                            >
                                <QrCodeIcon className="w-5 h-5" /> UPI
                            </button>
                        </div>

                        {activeTab === 'card' ? (
                            <div className="space-y-4">
                                <div className="h-40 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-4 flex flex-col justify-between shadow-lg relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                                    <div className="text-xl tracking-widest font-mono text-white/90">
                                        {cardNumber || '**** **** **** ****'}
                                    </div>
                                    <div className="flex justify-between text-white/80 font-mono text-sm">
                                        <span>{name || 'YOUR NAME'}</span>
                                        <span>{expiry || 'MM/YY'}</span>
                                    </div>
                                </div>
                                <input
                                    type="text"
                                    placeholder="Card Number"
                                    maxLength={19}
                                    value={cardNumber}
                                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                                    className="w-full bg-gray-800 border border-gray-700 rounded p-3 text-white focus:outline-none focus:border-primary"
                                />
                                <div className="flex gap-4">
                                    <input
                                        type="text"
                                        placeholder="MM/YY"
                                        maxLength={5}
                                        value={expiry}
                                        onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                                        className="w-1/2 bg-gray-800 border border-gray-700 rounded p-3 text-white focus:outline-none focus:border-primary"
                                    />
                                    <input
                                        type="password"
                                        placeholder="CVV"
                                        maxLength={4}
                                        value={cvv}
                                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                        className="w-1/2 bg-gray-800 border border-gray-700 rounded p-3 text-white focus:outline-none focus:border-primary"
                                    />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Cardholder Name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full bg-gray-800 border border-gray-700 rounded p-3 text-white focus:outline-none focus:border-primary"
                                />
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-6 space-y-4">
                                <div className="w-48 h-48 bg-white rounded-xl p-2 flex items-center justify-center">
                                    <QrCodeIcon className="w-40 h-40 text-black" />
                                </div>
                                <p className="text-gray-400 text-sm">Scan with any UPI app</p>
                            </div>
                        )}

                        <div className="mt-8 flex justify-between items-center">
                            <div>
                                <p className="text-gray-400 text-sm">Amount to pay</p>
                                <p className="text-2xl font-bold">{currency}{currentBookingForPayment?.amount}</p>
                            </div>
                            <button
                                onClick={handlePayment}
                                disabled={isProcessing}
                                className={`px-8 py-3 rounded-lg font-medium transition cursor-pointer ${isProcessing ? 'bg-gray-600 text-gray-300' : 'bg-primary text-white hover:bg-primary-dull'}`}
                            >
                                {isProcessing ? 'Processing...' : 'Pay Now'}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default PaymentModal;
