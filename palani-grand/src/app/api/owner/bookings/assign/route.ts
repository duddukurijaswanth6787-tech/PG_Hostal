import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BookingService } from "@/services/BookingService";
import { ApiResponse } from "@/lib/api-response";
import logger from "@/lib/logger";
import { BookingAssignSchema } from "@/lib/validation";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== 'OWNER') {
            return ApiResponse.forbidden();
        }

        const body = await req.json();
        const validation = BookingAssignSchema.safeParse(body);

        if (!validation.success) {
            return ApiResponse.error(validation.error.issues[0].message, 400);
        }

        const { bookingId, bedId, rentAmount } = validation.data;

        await BookingService.assignBed(bookingId, bedId, rentAmount);

        return ApiResponse.success(null, "Booking assigned successfully");
    } catch (error: unknown) {
        logger.error("Booking Assign API Error", { error });
        const err = error as { code?: string };
        if (err?.code === "P2031") {
            return ApiResponse.error("Database transaction mode is not available. Please retry.", 503);
        }
        return ApiResponse.internalError();
    }
}
