import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { RoomService } from "@/services/RoomService";
import { ApiResponse } from "@/lib/api-response";
import logger from "@/lib/logger";

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "OWNER") {
            return ApiResponse.forbidden();
        }

        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");

        const result = await RoomService.getPaginatedRooms(page, limit);
        return ApiResponse.success(result.data, "Rooms fetched successfully", result.metadata);
    } catch (error) {
        logger.error("Fetch Rooms API Error:", { error });
        return ApiResponse.internalError();
    }
}

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "OWNER") {
            return ApiResponse.forbidden();
        }

        const body = await req.json();
        const { floorId, roomNumber, type, sharing, price } = body;
        
        logger.info("Create Room Request:", { floorId, roomNumber, type, sharing, price });

        if (!floorId || !roomNumber || !type || !sharing || !price) {
            logger.warn("Create Room: Missing required fields", { floorId, roomNumber, type, sharing, price });
            return ApiResponse.error("Missing required fields", 400);
        }

        const room = await RoomService.createRoom(
            floorId, 
            String(roomNumber).trim(), 
            type, 
            parseInt(String(sharing)), 
            parseFloat(String(price))
        );

        return ApiResponse.success(room, "Room created successfully", undefined, 201);
    } catch (error: unknown) {
        const err = error as { message?: string; stack?: string; code?: string };
        logger.error("Create Room API Error:", { 
            message: err?.message,
            stack: err?.stack,
            code: err?.code // Prisma error codes
        });
        
        if (err?.code === 'P2002') {
            return ApiResponse.error("Room number already exists", 400);
        }

        return ApiResponse.error(err?.message || "Internal server error", 500);
    }
}

export async function PUT(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "OWNER") {
            return ApiResponse.forbidden();
        }

        const body = await req.json();
        const { id, type, price, sharing } = body;

        if (!id) {
            return ApiResponse.error("Missing Room ID", 400);
        }

        const room = await RoomService.updateRoom(
            id, 
            type, 
            parseFloat(String(price)), 
            parseInt(String(sharing))
        );

        return ApiResponse.success(room);
    } catch (error: unknown) {
        const err = error as { message?: string };
        logger.error("Update Room API Error:", { error: err?.message });
        return ApiResponse.error(err?.message || "Failed to update room", 400);
    }
}
