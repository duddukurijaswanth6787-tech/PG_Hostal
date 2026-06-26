import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface BookingState {
    selectedRoomId: string | null;
    setSelectedRoomId: (id: string | null) => void;
    clearBooking: () => void;
}

/**
 * Booking Store
 * Securely manages the selected room ID across navigation segments
 * without exposing database ObjectIDs in the URL.
 */
export const useBookingStore = create<BookingState>()(
    persist(
        (set) => ({
            selectedRoomId: null,
            setSelectedRoomId: (id) => set({ selectedRoomId: id }),
            clearBooking: () => set({ selectedRoomId: null }),
        }),
        {
            name: 'booking-storage',
            storage: createJSONStorage(() => sessionStorage),
        }
    )
);
