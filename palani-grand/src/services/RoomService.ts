import { RoomRepository } from "@/repositories/RoomRepository";
import logger from "@/lib/logger";
import prisma from "@/lib/prisma";
import { RoomType } from "@prisma/client";

export class RoomService {
    static async getPaginatedRooms(page: number, limit: number) {
        try {
            const skip = (page - 1) * limit;
            logger.info("Fetching owner rooms", { page, limit, skip });

            const total = await RoomRepository.count();
            const rooms = await RoomRepository.getPaginatedRooms(skip, limit);

            return {
                data: rooms,
                metadata: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            logger.error("Error in RoomService.getPaginatedRooms", { error });
            throw error;
        }
    }

    static async createRoom(floorId: string, roomNumber: string, type: RoomType, sharing: number, price: number) {
        try {
            const normalizedRoomNumber = String(roomNumber).trim().toUpperCase();
            logger.info("Creating room (Standalone-Safe)", { floorId, roomNumber: normalizedRoomNumber, type, sharing, price });
            
            const { getStandaloneDb, toObjectId } = await import("@/lib/mongodb-standalone");
            const db = await getStandaloneDb();

            // Enforce uniqueness at the application level because we insert natively (not via Prisma).
            // This also avoids edge cases where the Mongo unique index hasn't been created yet.
            const existingRoom = await db.collection("Room").findOne({ number: normalizedRoomNumber });
            if (existingRoom) {
                const err: any = new Error("Room number already exists");
                // Match Prisma's unique-constraint error code used by the API route.
                err.code = "P2002";
                throw err;
            }

            // 1. Create Room natively to avoid Prisma transaction
            const roomResult = await db.collection("Room").insertOne({
                number: normalizedRoomNumber,
                floorId: toObjectId(floorId),
                type,
                sharing,
                pricePerBed: price,
                createdAt: new Date(),
                updatedAt: new Date()
            });

            const roomId = roomResult.insertedId;

            // 2. Auto-generate Beds natively
            const bedData = [];
            for (let i = 0; i < sharing; i++) {
                const bedLetter = String.fromCharCode(65 + i);
                bedData.push({
                    roomId: roomId,
                    number: `${normalizedRoomNumber}-${bedLetter}`,
                    isOccupied: false,
                    createdAt: new Date(),
                    updatedAt: new Date()
                });
            }

            await db.collection("Bed").insertMany(bedData);
            
            // Return the room object (using Prisma to fetch the final state if needed, but here we construct it)
            return {
                id: roomId.toString(),
                number: normalizedRoomNumber,
                floorId: floorId,
                type,
                sharing,
                pricePerBed: price
            };
        } catch (error) {
            logger.error("Error in RoomService.createRoom (Standalone)", { error });
            throw error;
        }
    }

    static async updateRoom(id: string, type: RoomType, price: number, sharing: number) {
        try {
            logger.info("Updating room", { id, type, price, sharing });

            const { getStandaloneDb, toObjectId } = await import("@/lib/mongodb-standalone");
            const db = await getStandaloneDb();

            const roomObjectId = toObjectId(id);
            const currentRoom = await db.collection("Room").findOne({ _id: roomObjectId });
            if (!currentRoom) throw new Error("Room not found");

            const currentBeds = await db
                .collection("Bed")
                .find({ roomId: roomObjectId })
                .project({ _id: 1, number: 1, isOccupied: 1 })
                .toArray();

            const currentSharing = Number(currentRoom.sharing || 0);
            const normalizedRoomNumber = String(currentRoom.number || "").trim().toUpperCase();

            if (sharing !== currentSharing) {
                if (sharing > currentSharing) {
                    // Add beds
                    const bedsToAdd = sharing - currentSharing;
                    const bedData = [];
                    for (let i = 0; i < bedsToAdd; i++) {
                        const bedChar = String.fromCharCode(64 + currentSharing + 1 + i);
                        bedData.push({
                            roomId: roomObjectId,
                            number: `${normalizedRoomNumber}-${bedChar}`,
                            isOccupied: false
                        });
                    }
                    if (bedData.length > 0) {
                        await db.collection("Bed").insertMany(
                            bedData.map((b) => ({
                                ...b,
                                createdAt: new Date(),
                                updatedAt: new Date()
                            }))
                        );
                    }
                } else {
                    // Remove beds
                    const bedsToRemoveCount = currentSharing - sharing;
                    const vacantBeds = currentBeds
                        .filter((bed: any) => !bed.isOccupied)
                        .sort((a: any, b: any) => String(b.number).localeCompare(String(a.number)));

                    if (vacantBeds.length < bedsToRemoveCount) {
                        const occupiedCount = currentBeds.length - vacantBeds.length;
                        throw new Error(`Cannot reduce sharing. Room has ${occupiedCount} occupied beds.`);
                    }

                    const bedsToDelete = vacantBeds.slice(0, bedsToRemoveCount);
                    const bedIdsToDelete = bedsToDelete.map((b: any) => b._id);
                    if (bedIdsToDelete.length > 0) {
                        await db.collection("Bed").deleteMany({ _id: { $in: bedIdsToDelete } });
                    }
                }
            }

            await db.collection("Room").updateOne(
                { _id: roomObjectId },
                {
                    $set: {
                        type,
                        pricePerBed: price,
                        sharing,
                        updatedAt: new Date()
                    }
                }
            );

            // Return updated snapshot (minimal)
            return {
                id,
                number: normalizedRoomNumber,
                floorId: currentRoom.floorId?.toString?.() ?? String(currentRoom.floorId),
                type,
                sharing,
                pricePerBed: price
            };
        } catch (error) {
            logger.error("Error in RoomService.updateRoom", { error });
            throw error;
        }
    }

    static async deleteBed(bedId: string, userId: string) {
        try {
            logger.info("Deleting bed", { bedId });
            
            const prisma = (await import("@/lib/prisma")).default;
            
            return await prisma.$transaction(async (tx) => {
                const bed = await tx.bed.findUnique({
                    where: { id: bedId },
                    include: { room: true }
                });

                if (!bed) throw new Error("BED_NOT_FOUND");
                if (bed.isOccupied) throw new Error("BED_OCCUPIED");

                // 1. Delete Bed
                await tx.bed.delete({ where: { id: bedId } });

                // 2. Decrement Room Sharing
                await tx.room.update({
                    where: { id: bed.roomId },
                    data: { sharing: { decrement: 1 } }
                });

                const { AuditService } = require("./AuditService");
                await AuditService.logAction({
                    action: "BED_DELETED",
                    details: `Bed ${bedId} deleted from room ${bed.room.number}`,
                    entityType: "BED",
                    entityId: bedId,
                    userId
                });

                return true;
            });
        } catch (error) {
            logger.error("Error in RoomService.deleteBed", { error });
            throw error;
        }
    }
}
