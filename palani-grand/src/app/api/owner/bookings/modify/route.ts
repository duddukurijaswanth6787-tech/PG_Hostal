import { ApiResponse } from "@/lib/api-response";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BookingService } from "@/services/BookingService";
import { BookingModifySchema } from "@/lib/validation";

export async function PUT(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || session.user.role !== "OWNER") {
            return ApiResponse.forbidden();
        }

        const body = await req.json();
        const validation = BookingModifySchema.safeParse(body);

        if (!validation.success) {
            return ApiResponse.error(validation.error.issues[0].message, 400);
        }

        const { bookingId, currentBedId, newBedId, newAmount, nextDueDate, nextPaymentAmount } = validation.data;

        await BookingService.modifyBooking(
            bookingId, 
            currentBedId, 
            newBedId, 
            newAmount, 
            session.user.id,
            nextDueDate,
            nextPaymentAmount
        );

        return ApiResponse.success(null, "Resident updated successfully");

    } catch (error: unknown) {
        console.error("Modify Booking Error:", error);
        const err = error as { message?: string };
        return ApiResponse.internalError(err?.message);
    }
}
