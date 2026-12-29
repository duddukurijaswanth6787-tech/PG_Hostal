import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BookingService } from "@/services/BookingService";
import { ApiResponse } from "@/lib/api-response";
import logger from "@/lib/logger";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session) {
            return ApiResponse.unauthorized();
        }

        const body = await req.json();
        logger.info("Booking request payload received", {
            userId: session.user.id,
            payloadKeys: Object.keys(body || {}),
            roomId: body?.roomId,
        });
        const { roomId, userId, bedId } = body;

        // Optional direct-id payload validation (keeps existing room-based flow intact)
        if ((userId || bedId) && (!userId || !bedId)) {
            return ApiResponse.error("Missing required fields", 400);
        }

        if (!roomId) {
            return ApiResponse.error("Room ID is required", 400);
        }

        const booking = await BookingService.createBookingRequest(
            session.user.id,
            roomId,
            body
        );

        return ApiResponse.success(booking, "Booking request submitted successfully", undefined, 201);
    } catch (error: unknown) {
        logger.error("Booking Create API Error", { error });

        const err = error as { message?: string; code?: string };
        if (err?.message === "ACTIVE_BOOKING_EXISTS") {
            return ApiResponse.error("You already have an active booking.", 409);
        }
        if (err?.message === "ROOM_NOT_FOUND") {
            return ApiResponse.error("Room not found.", 404);
        }
        if (err?.message === "NO_BEDS_AVAILABLE") {
            return ApiResponse.error("No beds available in this room.", 409);
        }
        if (
            err?.message === "Missing required fields: userId or bedId" ||
            err?.message === "Missing required fields" ||
            err?.message === "Missing required field: rentAmount" ||
            err?.message === "Invalid field: rentAmount" ||
            err?.message === "Invalid field: checkInDate"
        ) {
            return ApiResponse.error(err.message, 400);
        }
        if (err?.message === "BED_OR_ROOM_NOT_FOUND") {
            return ApiResponse.error("Invalid bed selection.", 400);
        }
        if (err?.code === "P2031") {
            return ApiResponse.error("Database transaction mode is not available. Please retry.", 503);
        }

        return ApiResponse.internalError("Booking request failed. Please try again.");
    }
}
