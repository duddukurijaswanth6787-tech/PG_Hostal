import { ApiResponse } from "@/lib/api-response";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isValidObjectId } from "@/lib/validation";

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session || !isValidObjectId(session.user.id)) {
            return ApiResponse.unauthorized();
        }

        const booking = await prisma.booking.findFirst({
            where: {
                userId: session.user.id,
            },
            orderBy: {
                createdAt: "desc",
            },
            include: {
                bed: {
                    include: {
                        room: true,
                    },
                },
            },
        });

        if (!booking) {
            return ApiResponse.error("No bookings found", 404);
        }

        const cashApprovalPending = await prisma.payment.findFirst({
            where: {
                bookingId: booking.id,
                status: "CASH_REQUESTED",
                method: "CASH"
            },
            select: { id: true }
        });

        return ApiResponse.success({
            ...booking,
            cashApprovalPending: Boolean(cashApprovalPending)
        });
    } catch (error) {
        console.error("Fetch User Booking Error:", error);
        return ApiResponse.internalError();
    }
}
