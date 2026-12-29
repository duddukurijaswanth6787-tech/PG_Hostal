"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
    Shield, 
    Wifi, 
    Coffee, 
    Bath, 
    Wind, 
    ArrowRight, 
    MapPin,
    Info,
    CheckCircle
} from "lucide-react";
import Image from "next/image";
import { useBookingStore } from "@/store/useBookingStore";

interface RoomBed {
    id?: string;
    isOccupied: boolean;
}

interface RoomDetails {
    id: string;
    number: string;
    type: string;
    sharing: number;
    pricePerBed: number;
    beds: RoomBed[];
}

export default function RoomDetailsClient({ room }: { room: RoomDetails }) {
    const { data: session } = useSession();
    const router = useRouter();
    const { setSelectedRoomId } = useBookingStore();

    const handleBookNow = () => {
        setSelectedRoomId(room.id);
        if (!session) {
            router.push(`/login?callbackUrl=/book-room`);
            return;
        }
        router.push(`/book-room`);
    };

    const amenities = [
        { icon: Wifi, label: "High-speed Wi-Fi" },
        { icon: Wind, label: "AC Available" },
        { icon: Coffee, label: "3 Meals Included" },
        { icon: Bath, label: "Attached Washroom" },
        { icon: Shield, label: "24/7 Security" },
        { icon: Info, label: "Cleaning Service" },
    ];

    const occupiedBeds = room.beds.filter((b) => b.isOccupied).length;
    const totalBeds = room.beds.length;
    const availabilityStatus = totalBeds - occupiedBeds > 0 ? "Beds Available" : "Fully Occupied";

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
            <div className="grid lg:grid-cols-2 gap-12">
                {/* Left: Images */}
                <div className="space-y-6">
                    <div className="relative aspect-[4/3] rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white">
                        <Image
                            src="/hero-bg.png"
                            alt={room.number}
                            fill
                            className="object-cover"
                        />
                        <div className="absolute top-6 left-6 flex gap-2">
                             <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl text-xs font-bold text-gray-900 shadow-sm border border-white">
                                 {room.type} Room
                             </div>
                             <div className="bg-indigo-600 px-4 py-2 rounded-2xl text-xs font-bold text-white shadow-xl shadow-indigo-100">
                                 {room.sharing} Sharing
                             </div>
                        </div>
                    </div>
                </div>

                {/* Right: Info */}
                <div className="flex flex-col">
                    <div className="mb-8">
                        <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm mb-4">
                            <MapPin size={16} />
                            <span>Palani Grand, Hyderabad (Madhapur)</span>
                        </div>
                        <h1 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
                            Room {room.number}
                        </h1>
                        <p className="text-gray-500 text-lg leading-relaxed mb-6 font-medium">
                            Experience a premium stay with all essential amenities included.
                            Perfect for students and working professionals.
                        </p>
                        
                        <div className="flex items-baseline gap-2 mb-8">
                            <span className="text-4xl font-black text-indigo-600">₹{room.pricePerBed}</span>
                            <span className="text-gray-400 font-bold">/ month</span>
                        </div>
                    </div>

                    {/* Status Grid */}
                    <div className="grid grid-cols-2 gap-4 mb-10">
                        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
                            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-2">Availability</p>
                            <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${totalBeds - occupiedBeds > 0 ? 'bg-emerald-500' : 'bg-red-500'} animate-pulse`} />
                                <span className="text-lg font-bold text-gray-900">{availabilityStatus}</span>
                            </div>
                        </div>
                        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
                            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-2">Current Occupancy</p>
                            <span className="text-lg font-bold text-gray-900">{occupiedBeds} / {totalBeds} Beds Taken</span>
                        </div>
                    </div>

                    {/* Amenities */}
                    <div className="mb-10">
                         <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                             <CheckCircle size={20} className="text-emerald-500" />
                             What&apos;s Included
                         </h3>
                         <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-6">
                             {amenities.map((item, idx) => (
                                 <div key={idx} className="flex items-center gap-3">
                                     <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-600 group-hover:bg-indigo-50 transition-all">
                                         <item.icon size={20} />
                                     </div>
                                     <span className="text-sm font-bold text-gray-600">{item.label}</span>
                                 </div>
                             ))}
                         </div>
                    </div>

                    <div className="mt-auto space-y-4">
                        <button
                            onClick={handleBookNow}
                            disabled={occupiedBeds >= totalBeds}
                            className="w-full bg-indigo-600 text-white px-8 py-5 rounded-[2rem] font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-50 disabled:grayscale disabled:hover:scale-100"
                        >
                            {occupiedBeds >= totalBeds ? "Room Fully Occupied" : "Secure Your Bed Now"} <ArrowRight size={22} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
