"use client";

import { useState, useEffect } from "react";
import { X, ShieldCheck, Loader2, CreditCard, IndianRupee } from "lucide-react";
import { format } from "date-fns";
import axios from "axios";
import { toast } from "react-hot-toast";

interface CustomerBooking {
    id: string;
    status?: string;
    rentAmount?: number | null;
    nextPaymentAmount?: number | null;
    nextDueDate?: string | Date | null;
    checkInDate?: string | Date | null;
    bed?: {
        id: string;
        number: string;
        room?: {
            number?: string | null;
            type?: string | null;
        } | null;
    } | null;
}

export interface CustomerRecord {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    profile?: {
        fullName?: string | null;
        mobileNumber?: string | null;
        dob?: string | Date | null;
        gender?: string | null;
        occupation?: string | null;
        permanentAddress?: string | null;
        idType?: string | null;
        idNumber?: string | null;
    } | null;
    bookings?: CustomerBooking[];
}

interface CustomerPaymentRecord {
    id: string;
    amount: number;
    status: string;
    method?: string | null;
    createdAt: string | Date;
}

interface CustomerModalsProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    customer: CustomerRecord | null;
}

export function CustomerModals({ isOpen, setIsOpen, customer }: CustomerModalsProps) {
    const [payments, setPayments] = useState<CustomerPaymentRecord[]>([]);
    const [loading, setLoading] = useState(false);

    // Payment Management State
    const [feeAmount, setFeeAmount] = useState("");
    const [feeDate, setFeeDate] = useState("");
    const [cycleStart, setCycleStart] = useState<Date | null>(null);
    const [cycleEnd, setCycleEnd] = useState<Date | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (isOpen && customer?.bookings?.[0]?.id) {
            fetchPayments(customer.bookings[0].id, customer.bookings[0]);

            // Initialize fee management states
            const activeBooking = customer.bookings[0];
            setFeeAmount(activeBooking.nextPaymentAmount?.toString() || activeBooking.rentAmount?.toString() || "");
            if (activeBooking.nextDueDate) {
                setFeeDate(new Date(activeBooking.nextDueDate).toISOString().split('T')[0]);
            } else if (activeBooking.checkInDate) {
                const fallbackNextDue = new Date(activeBooking.checkInDate);
                fallbackNextDue.setMonth(fallbackNextDue.getMonth() + 1);
                setFeeDate(fallbackNextDue.toISOString().split('T')[0]);
            } else {
                setFeeDate("");
            }
        } else {
            setPayments([]);
            setCycleStart(null);
            setCycleEnd(null);
        }
    }, [isOpen, customer]);

    const fetchPayments = async (bookingId: string, activeBooking?: CustomerBooking) => {
        try {
            setLoading(true);
            const response = await axios.get(`/api/owner/customers/${bookingId}/payments`);
            const paymentRows: CustomerPaymentRecord[] = response.data.data || [];
            setPayments(paymentRows);

            // Auto-calculate fee cycle from customer data.
            const latestSuccess = paymentRows.find((p) => p.status === "SUCCESS");
            const computedStart = latestSuccess?.createdAt
                ? new Date(latestSuccess.createdAt)
                : activeBooking?.checkInDate
                    ? new Date(activeBooking.checkInDate)
                    : null;

            let computedEnd: Date | null = activeBooking?.nextDueDate ? new Date(activeBooking.nextDueDate) : null;
            if (!computedEnd && computedStart) {
                computedEnd = new Date(computedStart);
                computedEnd.setMonth(computedEnd.getMonth() + 1);
            }

            setCycleStart(computedStart);
            setCycleEnd(computedEnd);

            if (!feeDate && computedEnd) {
                setFeeDate(computedEnd.toISOString().split('T')[0]);
            }
        } catch (error) {
            console.error("Error fetching payments:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateFee = async () => {
        try {
            const activeBooking = customer?.bookings?.[0];
            if (!activeBooking) return;
            if (!feeDate) {
                toast.error("Please select next due date");
                return;
            }
            if (!feeAmount || Number.isNaN(parseFloat(feeAmount))) {
                toast.error("Please enter valid next payment amount");
                return;
            }

            setIsUpdating(true);
            await axios.put("/api/owner/bookings/modify", {
                bookingId: activeBooking.id,
                currentBedId: activeBooking.bed?.id,
                newBedId: activeBooking.bed?.id,
                newAmount: activeBooking.rentAmount,
                nextDueDate: feeDate,
                nextPaymentAmount: parseFloat(feeAmount)
            });

            toast.success("Fee details updated successfully");
        } catch (error) {
            console.error("Error updating fee details:", error);
            toast.error("Failed to update fee details");
        } finally {
            setIsUpdating(false);
        }
    };

    if (!isOpen || !customer) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
                {/* Header */}
                <div className="bg-indigo-600 px-8 py-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md border-2 border-white/30 flex items-center justify-center text-xl font-bold text-white shadow-inner">
                            {customer.image ? (
                                <img src={customer.image} alt={customer.name || "User"} className="w-full h-full rounded-full object-cover" />
                            ) : (
                                customer.name?.[0]?.toUpperCase() || "U"
                            )}
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white tracking-tight">{customer.profile?.fullName || customer.name}</h2>
                            <p className="text-indigo-100 text-sm font-medium">{customer.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsOpen(false)}
                        className="p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-8 max-h-[70vh] overflow-y-auto">
                    <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                        {/* Personal Details */}
                        <div className="col-span-2">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-1 h-4 bg-indigo-600 rounded-full"></span>
                                Personal Details
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <p className="text-xs font-medium text-gray-400 uppercase mb-1">Mobile Number</p>
                                    <p className="font-bold text-gray-800">{customer.profile?.mobileNumber || "N/A"}</p>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <p className="text-xs font-medium text-gray-400 uppercase mb-1">Date of Birth</p>
                                    <p className="font-bold text-gray-800">
                                        {customer.profile?.dob ? format(new Date(customer.profile.dob), "dd MMM yyyy") : "N/A"}
                                    </p>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <p className="text-xs font-medium text-gray-400 uppercase mb-1">Gender</p>
                                    <p className="font-bold text-gray-800 capitalize">{customer.profile?.gender || "N/A"}</p>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <p className="text-xs font-medium text-gray-400 uppercase mb-1">Occupation</p>
                                    <p className="font-bold text-gray-800 capitalize">{customer.profile?.occupation || "N/A"}</p>
                                </div>
                            </div>
                        </div>

                        {/* Stay Details */}
                        <div className="col-span-2">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-1 h-4 bg-amber-500 rounded-full"></span>
                                Stay Details
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4">
                                    <p className="text-xs font-bold text-amber-600 uppercase mb-1">Room Assignment</p>
                                    <p className="font-extrabold text-gray-900">
                                        {customer.bookings?.[0]?.bed?.room?.number || "Not Assigned"}
                                    </p>
                                </div>
                                <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4">
                                    <p className="text-xs font-bold text-amber-600 uppercase mb-1">Bed Assignment</p>
                                    <p className="font-extrabold text-gray-900">
                                        {customer.bookings?.[0]?.bed?.number ? `Bed ${customer.bookings[0].bed.number.split('-').pop()}` : "Not Assigned"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Address & ID */}
                        <div className="col-span-2 md:col-span-1">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-1 h-4 bg-emerald-500 rounded-full"></span>
                                Address & ID
                            </h3>
                            <div className="space-y-4">
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <p className="text-xs font-medium text-gray-400 uppercase mb-1">Address</p>
                                    <p className="font-bold text-gray-800 text-sm">{customer.profile?.permanentAddress || "N/A"}</p>
                                </div>
                                <div className="bg-gray-50 rounded-xl p-4">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="text-xs font-medium text-gray-400 uppercase mb-1">ID Proof ({customer.profile?.idType})</p>
                                            <p className="font-bold text-gray-800 font-mono tracking-wide">{customer.profile?.idNumber || "N/A"}</p>
                                        </div>
                                        <ShieldCheck size={20} className="text-emerald-500" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Payment Management Section */}
                        <div className="col-span-2 mt-4 border-t border-gray-100 pt-6">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-1 h-4 bg-purple-500 rounded-full"></span>
                                Payment Management
                            </h3>

                            <div className="mb-4 bg-white border border-purple-100 rounded-xl p-4">
                                <p className="text-[10px] font-bold text-purple-600 uppercase mb-2">Current Fee Cycle</p>
                                <p className="text-sm font-bold text-gray-800">
                                    {cycleStart ? format(new Date(cycleStart), "dd-MM-yyyy") : "--"}
                                    {" "}to{" "}
                                    {cycleEnd ? format(new Date(cycleEnd), "dd-MM-yyyy") : "--"}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Admin can modify next due date and next payment amount below.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-purple-50/50 p-4 rounded-2xl border border-purple-100">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-purple-600 uppercase px-1">Next Payment Amount</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-400">
                                            <IndianRupee size={14} />
                                        </div>
                                        <input
                                            type="number"
                                            className="w-full bg-white border border-purple-100 rounded-xl pl-9 pr-4 py-2 text-sm font-bold text-purple-900 outline-none focus:ring-2 focus:ring-purple-200"
                                            value={feeAmount}
                                            onChange={(e) => setFeeAmount(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-purple-600 uppercase px-1">Next Due Date</label>
                                    <input
                                        type="date"
                                        className="w-full bg-white border border-purple-100 rounded-xl px-4 py-2 text-sm font-bold text-purple-900 outline-none focus:ring-2 focus:ring-purple-200"
                                        value={feeDate}
                                        onChange={(e) => setFeeDate(e.target.value)}
                                    />
                                </div>
                                <div className="md:col-span-2 flex justify-end">
                                    <button
                                        disabled={isUpdating}
                                        onClick={handleUpdateFee}
                                        className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-purple-700 transition-all flex items-center gap-2"
                                    >
                                        {isUpdating ? <Loader2 size={12} className="animate-spin" /> : null}
                                        Update Fee Details
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Payment History Section */}
                        <div className="col-span-2 mt-4 border-t border-gray-100 pt-6">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-1 h-4 bg-blue-500 rounded-full"></span>
                                Recent Payments
                            </h3>

                            {loading ? (
                                <div className="flex items-center justify-center p-6 bg-gray-50 rounded-2xl">
                                    <Loader2 size={20} className="text-indigo-600 animate-spin" />
                                </div>
                            ) : payments.length === 0 ? (
                                <div className="p-6 bg-gray-50 rounded-2xl text-center">
                                    <p className="text-xs font-bold text-gray-400">No payment records found.</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {payments.slice(0, 5).map((payment) => (
                                        <div key={payment.id} className="bg-gray-50 p-4 rounded-2xl flex items-center justify-between border border-gray-100/50">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-xl text-white ${payment.status === 'SUCCESS' ? 'bg-emerald-500' :
                                                        payment.status === 'PENDING' ? 'bg-amber-500' :
                                                            'bg-red-500'
                                                    }`}>
                                                    {payment.method === 'CASH' ? <IndianRupee size={16} /> : <CreditCard size={16} />}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-extrabold text-gray-900">₹{payment.amount}</p>
                                                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                                                        <span>{format(new Date(payment.createdAt), "dd MMM yy")}</span>
                                                        <span>•</span>
                                                        <span>{payment.method || 'Online'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-lg ${payment.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-700' :
                                                    'bg-amber-100 text-amber-700'
                                                }`}>
                                                {payment.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end">
                    <button
                        onClick={() => setIsOpen(false)}
                        className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold text-sm shadow-lg hover:bg-gray-800 transition-all"
                    >
                        Close Profile
                    </button>
                </div>
            </div>
        </div>
    );
}
