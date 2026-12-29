"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Edit2, Trash2, Bed, IndianRupee, X, Users, CheckCircle2 } from "lucide-react";
import { toast } from "react-hot-toast";
import axios from "axios";
import { RoomModals } from "./RoomModals";

export interface OccupantUser {
    id: string;
    name?: string | null;
    email?: string | null;
    profile?: {
        fullName?: string | null;
        mobileNumber?: string | null;
        occupation?: string | null;
        collegeOrCompany?: string | null;
        permanentAddress?: string | null;
        idType?: string | null;
        idNumber?: string | null;
    } | null;
}

export interface InfrastructureBed {
    id: string;
    number: string;
    isOccupied: boolean;
    bookings?: Array<{
        id: string;
        rentAmount?: number | null;
        bedId?: string | null;
        user: OccupantUser;
    }>;
}

export interface InfrastructureRoom {
    id: string;
    number: string;
    type: string;
    sharing: number;
    pricePerBed: number;
    beds: InfrastructureBed[];
}

export interface InfrastructureFloor {
    id: string;
    number: number;
    name: string;
    rooms: InfrastructureRoom[];
}

interface OccupantDetails {
    bedId: string;
    bedNumber: string;
    user: OccupantUser;
    bookingId: string;
    amount: number;
}

interface InfrastructureViewProps {
    initialData: InfrastructureFloor[];
}

export function InfrastructureView({ initialData }: InfrastructureViewProps) {
    const [roomsData, setRoomsData] = useState<InfrastructureFloor[]>(initialData);
    const [expandedFloor, setExpandedFloor] = useState<string | null>(initialData.length > 0 ? initialData[0].id : null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isAddFloorModalOpen, setIsAddFloorModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<InfrastructureRoom | null>(null);
    const [occupantDetails, setOccupantDetails] = useState<OccupantDetails | null>(null);
    const [isEditingOccupant, setIsEditingOccupant] = useState(false);
    const [isSwappingOccupant, setIsSwappingOccupant] = useState(false);
    const [swapSelectedFloor, setSwapSelectedFloor] = useState<InfrastructureFloor | null>(null);
    const [swapSelectedRoom, setSwapSelectedRoom] = useState<InfrastructureRoom | null>(null);
    const [swapSelectedBed, setSwapSelectedBed] = useState<InfrastructureBed | null>(null);
    const [modifyForm, setModifyForm] = useState({
        newBedId: "",
        newAmount: 0
    });
    const [swapForm, setSwapForm] = useState({
        targetBedId: ""
    });

    const refreshData = async () => {
        try {
            const response = await axios.get("/api/owner/infrastructure");
            setRoomsData(response.data.data || response.data);
        } catch {
            toast.error("Failed to refresh data");
        }
    };

    const handleUpdateResident = async () => {
        if (!occupantDetails) return;
        try {
            await axios.put("/api/owner/bookings/modify", {
                bookingId: occupantDetails.bookingId,
                currentBedId: occupantDetails.bedId,
                newBedId: modifyForm.newBedId,
                newAmount: modifyForm.newAmount
            });
            toast.success("Resident updated");
            setOccupantDetails(null);
            setIsEditingOccupant(false);
            refreshData();
        } catch (error: unknown) {
            const err = error as { response?: { data?: { error?: string } } };
            toast.error(err.response?.data?.error || "Failed to update");
        }
    };

    const handleSwapResident = async () => {
        if (!occupantDetails) return;
        if (!swapForm.targetBedId) {
            toast.error("Please select a target occupied bed");
            return;
        }
        try {
            await axios.post("/api/owner/bookings/swap", {
                bookingId1: occupantDetails.bookingId,
                targetBedId: swapForm.targetBedId
            });
            toast.success("Residents swapped successfully");
            setOccupantDetails(null);
            setIsSwappingOccupant(false);
            refreshData();
        } catch (error: unknown) {
            const err = error as { response?: { data?: { error?: string; message?: string } } };
            toast.error(err.response?.data?.error || err.response?.data?.message || "Failed to swap residents");
        }
    };

    const handleDeleteRoom = async (roomId: string, roomNumber: string) => {
        if (!confirm(`Are you sure you want to delete Room ${roomNumber}?`)) return;
        try {
            await axios.delete(`/api/owner/rooms/${roomId}`);
            toast.success("Room deleted");
            refreshData();
        } catch {
            toast.error("Failed to delete room");
        }
    };

    const handleDeleteBed = async (bedId: string, bedNumber: string) => {
        if (!confirm(`Are you sure you want to delete Bed ${bedNumber}?`)) return;
        try {
            await axios.delete(`/api/owner/beds/${bedId}`);
            toast.success("Bed deleted");
            refreshData();
        } catch {
            toast.error("Failed to delete bed");
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Infrastructure View</h2>
                    <p className="text-sm text-gray-500">Manage rooms and bed assignments across all floors.</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => setIsAddFloorModalOpen(true)} className="bg-white text-indigo-600 border-2 border-indigo-200 px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-50 transition-all shadow-sm">
                        <Plus size={20} /> Add Floor
                    </button>
                    <button onClick={() => setIsAddModalOpen(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
                        <Plus size={20} /> Add Room
                    </button>
                </div>
            </div>

            {roomsData.map(floor => (
                <div key={floor.id} className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                    <button
                        onClick={() => setExpandedFloor(expandedFloor === floor.id ? null : floor.id)}
                        className="w-full px-8 py-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                    >
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-bold">
                                {Number(floor.number) === 6 ? 'P' : floor.number}
                            </div>
                            <div className="text-left">
                                <h3 className="font-bold text-gray-900">{floor.name}</h3>
                                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">{floor.rooms.length} Rooms • {floor.rooms.reduce((acc: number, r) => acc + r.beds.length, 0)} Beds</p>
                            </div>
                        </div>
                        {expandedFloor === floor.id ? <ChevronUp className="text-gray-400" /> : <ChevronDown className="text-gray-400" />}
                    </button>

                    {expandedFloor === floor.id && (
                        <div className="px-8 pb-8 animate-in fade-in slide-in-from-top-4 duration-300">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4 border-t border-gray-50">
                                {floor.rooms.map((room) => (
                                    <div key={room.id} className="bg-gray-50/50 rounded-2xl p-6 border border-gray-100">
                                        <div className="flex justify-between items-start mb-6">
                                            <div>
                                                <h4 className="text-lg font-extrabold text-gray-900">Room {room.number}</h4>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-tighter ${room.type === 'AC' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                                                        {room.type}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{room.sharing} Sharing</span>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button onClick={() => { setEditingRoom(room); setIsEditModalOpen(true); }} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all shadow-sm">
                                                    <Edit2 size={14} />
                                                </button>
                                                <button onClick={() => handleDeleteRoom(room.id, room.number)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shadow-sm">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-4 gap-3">
                                            {room.beds.map((bed) => (
                                                <div key={bed.id} className="relative group">
                                                    {!bed.isOccupied && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDeleteBed(bed.id, bed.number); }}
                                                            className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:bg-red-200"
                                                        >
                                                            <X size={10} strokeWidth={3} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => {
                                                            if (bed.isOccupied) {
                                                                const booking = bed.bookings?.[0];
                                                                if (booking) {
                                                                    setOccupantDetails({
                                                                        bedId: bed.id,
                                                                        bedNumber: bed.number,
                                                                        user: booking.user,
                                                                        bookingId: booking.id,
                                                                        amount: booking.rentAmount || room.pricePerBed
                                                                    });
                                                                    setModifyForm({ newBedId: bed.id, newAmount: booking.rentAmount || room.pricePerBed });
                                                                    setIsEditingOccupant(false);
                                                                    setIsSwappingOccupant(false);
                                                                    setSwapForm({ targetBedId: "" });
                                                                    setSwapSelectedFloor(null);
                                                                    setSwapSelectedRoom(null);
                                                                    setSwapSelectedBed(null);
                                                                } else {
                                                                    (async () => {
                                                                        try {
                                                                            const res = await axios.get(`/api/owner/beds/${bed.id}/resident`);
                                                                            const resident = res.data?.data;
                                                                            if (!resident) {
                                                                                toast.error("No resident details found");
                                                                                return;
                                                                            }
                                                                            setOccupantDetails({
                                                                                bedId: bed.id,
                                                                                bedNumber: bed.number,
                                                                                user: resident.user,
                                                                                bookingId: resident.id,
                                                                                amount: resident.rentAmount || room.pricePerBed
                                                                            });
                                                                            setModifyForm({
                                                                                newBedId: bed.id,
                                                                                newAmount: resident.rentAmount || room.pricePerBed
                                                                            });
                                                                            setIsEditingOccupant(false);
                                                                            setIsSwappingOccupant(false);
                                                                            setSwapForm({ targetBedId: "" });
                                                                            setSwapSelectedFloor(null);
                                                                            setSwapSelectedRoom(null);
                                                                            setSwapSelectedBed(null);
                                                                        } catch (e: unknown) {
                                                                            const err = e as { response?: { data?: { error?: string } } };
                                                                            toast.error(err.response?.data?.error || "Failed to load resident details");
                                                                        }
                                                                    })();
                                                                }
                                                            }
                                                        }}
                                                        className={`w-full aspect-square rounded-xl flex flex-col items-center justify-center gap-1 transition-all border-2 ${bed.isOccupied ? 'bg-red-50 border-red-100 text-red-600 hover:bg-red-100' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}
                                                    >
                                                        <Bed size={16} />
                                                        <span className="text-[10px] font-bold">{bed.number.split('-')[1]}</span>
                                                    </button>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="mt-6 pt-4 border-t border-gray-100">
                                            <div className="flex items-center justify-between bg-indigo-50 p-3 rounded-xl border border-indigo-100">
                                                <div className="flex items-center gap-2">
                                                    <IndianRupee size={18} className="text-indigo-600" />
                                                    <div>
                                                        <p className="text-[10px] font-bold text-indigo-600 uppercase">Price per Bed</p>
                                                        <p className="text-xl font-extrabold text-indigo-900">₹{room.pricePerBed?.toLocaleString()}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ))}

            {/* Occupant Details Modal */}
            {occupantDetails && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setOccupantDetails(null)} />
                    <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8">
                        {isSwappingOccupant ? (
                            <div className="space-y-4">
                                <h3 className="text-xl font-extrabold">Swap Resident</h3>
                                <p className="text-xs font-bold text-gray-400 uppercase">
                                    Current: {occupantDetails.bedNumber}
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                    <select
                                        className="w-full bg-gray-50 rounded-xl px-4 py-3 outline-none font-bold text-sm"
                                        value={swapSelectedFloor?.id || ""}
                                        onChange={(e) => {
                                            const floor = roomsData.find((f) => f.id === e.target.value) ?? null;
                                            setSwapSelectedFloor(floor);
                                            setSwapSelectedRoom(null);
                                            setSwapSelectedBed(null);
                                            setSwapForm({ targetBedId: "" });
                                        }}
                                    >
                                        <option value="">Select Floor</option>
                                        {roomsData.map((f) => (
                                            <option key={f.id} value={f.id}>{f.name}</option>
                                        ))}
                                    </select>

                                    <select
                                        className="w-full bg-gray-50 rounded-xl px-4 py-3 outline-none font-bold text-sm"
                                        disabled={!swapSelectedFloor}
                                        value={swapSelectedRoom?.id || ""}
                                        onChange={(e) => {
                                            const room = swapSelectedFloor?.rooms?.find((r) => r.id === e.target.value) ?? null;
                                            setSwapSelectedRoom(room);
                                            setSwapSelectedBed(null);
                                            setSwapForm({ targetBedId: "" });
                                        }}
                                    >
                                        <option value="">Select Room</option>
                                        {swapSelectedFloor?.rooms?.map((r) => (
                                            <option key={r.id} value={r.id}>Room {r.number} ({r.type})</option>
                                        ))}
                                    </select>
                                </div>

                                {swapSelectedRoom && (
                                    <div className="space-y-3">
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            Select occupied bed
                                        </p>
                                        <div className="grid grid-cols-4 gap-3">
                                            {swapSelectedRoom.beds
                                                .filter((b) => b.isOccupied && b.id !== occupantDetails.bedId)
                                                .map((b) => (
                                                    <button
                                                        key={b.id}
                                                        onClick={() => {
                                                            setSwapSelectedBed(b);
                                                            setSwapForm({ targetBedId: b.id });
                                                        }}
                                                        className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-1 transition-all border-2 ${
                                                            swapSelectedBed?.id === b.id
                                                                ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100"
                                                                : "bg-white border-gray-100 text-gray-600 hover:border-indigo-100"
                                                        }`}
                                                    >
                                                        <Bed size={16} />
                                                        <span className="text-[10px] font-bold">{b.number.split("-")[1]}</span>
                                                    </button>
                                                ))}
                                        </div>
                                        {swapSelectedRoom.beds.filter((b) => b.isOccupied && b.id !== occupantDetails.bedId).length === 0 && (
                                            <div className="p-3 bg-gray-50 rounded-xl text-center">
                                                <p className="text-xs font-bold text-gray-400">No other occupied beds in this room.</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <button onClick={handleSwapResident} className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold">
                                    Confirm Swap
                                </button>
                                <button
                                    onClick={() => setIsSwappingOccupant(false)}
                                    className="w-full text-sm font-bold text-gray-500"
                                >
                                    Cancel
                                </button>
                            </div>
                        ) : isEditingOccupant ? (
                            <div className="space-y-4">
                                <h3 className="text-xl font-extrabold">Update Resident</h3>
                                <select
                                    className="w-full bg-gray-50 rounded-xl px-4 py-3 outline-none"
                                    value={modifyForm.newBedId}
                                    onChange={(e) => setModifyForm({ ...modifyForm, newBedId: e.target.value })}
                                >
                                    <option value={occupantDetails.bedId}>Current: {occupantDetails.bedNumber}</option>
                                    {roomsData.flatMap(f => f.rooms).flatMap(r => r.beds).filter(b => b.id !== occupantDetails.bedId).map(b => (
                                        <option key={b.id} value={b.id}>{b.number} (Room {b.number.split('-')[0]}) {b.isOccupied ? "(Occupied)" : ""}</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    className="w-full bg-gray-50 rounded-xl px-4 py-3 outline-none"
                                    value={modifyForm.newAmount}
                                    onChange={(e) => setModifyForm({ ...modifyForm, newAmount: parseFloat(e.target.value) })}
                                />
                                <button onClick={handleUpdateResident} className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold">Save Changes</button>
                                <button onClick={() => setIsEditingOccupant(false)} className="w-full text-sm font-bold text-gray-500">Cancel</button>
                            </div>
                        ) : (
                            <div className="text-center">
                                <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4 uppercase">
                                    {(occupantDetails.user.profile?.fullName || occupantDetails.user.name || "U")[0]}
                                </div>
                                <h3 className="text-xl font-extrabold mb-1">{occupantDetails.user.profile?.fullName || occupantDetails.user.name}</h3>
                                <p className="text-xs font-bold text-gray-400 uppercase mb-6">Bed {occupantDetails.bedNumber.split('-')[1]}</p>
                                <div className="space-y-3 text-left bg-gray-50 rounded-2xl p-4 mb-6">
                                    <div className="flex items-center gap-3">
                                        <Users size={16} className="text-indigo-600" />
                                        <span className="text-sm font-bold">{occupantDetails.user.profile?.mobileNumber || "N/A"}</span>
                                    </div>
                                    {occupantDetails.user.email && (
                                        <div className="flex items-center gap-3">
                                            <Users size={16} className="text-indigo-600 opacity-0" />
                                            <span className="text-xs font-bold text-gray-700">{occupantDetails.user.email}</span>
                                        </div>
                                    )}
                                    {(occupantDetails.user.profile?.occupation || occupantDetails.user.profile?.collegeOrCompany) && (
                                        <div className="flex items-center gap-3">
                                            <Users size={16} className="text-indigo-600 opacity-0" />
                                            <span className="text-xs font-bold text-gray-700">
                                                {occupantDetails.user.profile?.occupation || "—"}
                                                {occupantDetails.user.profile?.collegeOrCompany ? ` • ${occupantDetails.user.profile.collegeOrCompany}` : ""}
                                            </span>
                                        </div>
                                    )}
                                    {occupantDetails.user.profile?.permanentAddress && (
                                        <div className="flex items-center gap-3">
                                            <Users size={16} className="text-indigo-600 opacity-0" />
                                            <span className="text-xs font-bold text-gray-700 line-clamp-2">
                                                {occupantDetails.user.profile.permanentAddress}
                                            </span>
                                        </div>
                                    )}
                                    {(occupantDetails.user.profile?.idType || occupantDetails.user.profile?.idNumber) && (
                                        <div className="flex items-center gap-3">
                                            <Users size={16} className="text-indigo-600 opacity-0" />
                                            <span className="text-xs font-bold text-gray-700">
                                                {occupantDetails.user.profile?.idType || "ID"}: {occupantDetails.user.profile?.idNumber || "—"}
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-3">
                                        <CheckCircle2 size={16} className="text-emerald-600" />
                                        <span className="text-sm font-bold">Active Resident</span>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <button onClick={() => setIsEditingOccupant(true)} className="py-3 bg-gray-100 rounded-xl font-bold text-sm">Edit / Move</button>
                                    <button onClick={() => setIsSwappingOccupant(true)} className="py-3 bg-indigo-50 text-indigo-700 rounded-xl font-bold text-sm">Swap Room</button>
                                    <button
                                        onClick={() => {
                                            const name = occupantDetails.user.profile?.fullName || occupantDetails.user.name || "";
                                            sessionStorage.setItem(
                                                "ownerPaymentsFilter",
                                                JSON.stringify({ userId: occupantDetails.user.id, name })
                                            );
                                            window.location.href = `/owner/payments`;
                                        }}
                                        className="col-span-2 py-3 bg-emerald-50 text-emerald-700 rounded-xl font-bold text-sm hover:bg-emerald-100 transition-colors"
                                    >
                                        Payments &gt;
                                    </button>
                                    <button onClick={() => setOccupantDetails(null)} className="col-span-2 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm">Close</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <RoomModals 
                isAddModalOpen={isAddModalOpen} setIsAddModalOpen={setIsAddModalOpen}
                isAddFloorModalOpen={isAddFloorModalOpen} setIsAddFloorModalOpen={setIsAddFloorModalOpen}
                isEditModalOpen={isEditModalOpen} setIsEditModalOpen={setIsEditModalOpen}
                editingRoom={editingRoom} roomsData={roomsData} onSuccess={refreshData}
            />
        </div>
    );
}
