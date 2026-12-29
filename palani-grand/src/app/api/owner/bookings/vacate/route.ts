import { ApiResponse } from "@/lib/api-response";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BookingService } from "@/services/BookingService";
import { BookingVacateSchema } from "@/lib/validation";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || session.user.role !== "OWNER") {
            return ApiResponse.forbidden();
        }

        const body = await req.json();
        const validation = BookingVacateSchema.safeParse(body);

        if (!validation.success) {
            return ApiResponse.error(validation.error.issues[0].message, 400);
        }

        const { bookingId, bedId } = validation.data;

        await BookingService.vacateBooking(bookingId, bedId, session.user.id);

        return ApiResponse.success(null, "Resident vacated successfully");

    } catch (error: unknown) {
        console.error("Vacate Resident Error:", error);
        const err = error as { message?: string };
        return ApiResponse.internalError(err?.message);
    }
}
