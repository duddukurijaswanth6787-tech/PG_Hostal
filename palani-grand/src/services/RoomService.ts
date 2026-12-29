import { RoomRepository } from "@/repositories/RoomRepository";
import logger from "@/lib/logger";
import prisma from "@/lib/prisma";
import { RoomType } from "@prisma/client";
import { AuditService } from "@/services/AuditService";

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
            logger.info("Creating room", { floorId, roomNumber: normalizedRoomNumber, type, sharing, price });

            return await prisma.$transaction(async (tx) => {
                const existingRoom = await tx.room.findUnique({
                    where: { number: normalizedRoomNumber }
                });
                if (existingRoom) {
                    const err = new Error("Room number already exists") as Error & { code?: string };
                    err.code = "P2002";
                    throw err;
                }

                const bedsToCreate = Array.from({ length: sharing }, (_, i) => ({
                    number: `${normalizedRoomNumber}-${String.fromCharCode(65 + i)}`,
                    isOccupied: false
                }));

                return await tx.room.create({
                    data: {
                        number: normalizedRoomNumber,
                        floorId,
                        type,
                        sharing,
                        pricePerBed: price,
                        beds: {
                            create: bedsToCreate
                        }
                    }
                });
            });
        } catch (error) {
            logger.error("Error in RoomService.createRoom", { error });
            throw error;
        }
    }

    static async updateRoom(id: string, type: RoomType, price: number, sharing: number) {
        try {
            logger.info("Updating room", { id, type, price, sharing });

            return await prisma.$transaction(async (tx) => {
                const currentRoom = await tx.room.findUnique({
                    where: { id },
                    include: { beds: true }
                });
                if (!currentRoom) throw new Error("Room not found");

                const currentSharing = Number(currentRoom.sharing || 0);
                const normalizedRoomNumber = String(currentRoom.number || "").trim().toUpperCase();

                if (sharing !== currentSharing) {
                    if (sharing > currentSharing) {
                        const bedsToAdd = sharing - currentSharing;
                        const bedData = Array.from({ length: bedsToAdd }, (_, i) => ({
                            roomId: id,
                            number: `${normalizedRoomNumber}-${String.fromCharCode(64 + currentSharing + 1 + i)}`,
                            isOccupied: false
                        }));
                        if (bedData.length > 0) {
                            await tx.bed.createMany({ data: bedData });
                        }
                    } else {
                        const bedsToRemoveCount = currentSharing - sharing;
                        const vacantBeds = currentRoom.beds
                            .filter((bed) => !bed.isOccupied)
                            .sort((a, b) => String(b.number).localeCompare(String(a.number)));

                        if (vacantBeds.length < bedsToRemoveCount) {
                            const occupiedCount = currentRoom.beds.length - vacantBeds.length;
                            throw new Error(`Cannot reduce sharing. Room has ${occupiedCount} occupied beds.`);
                        }

                        const bedIdsToDelete = vacantBeds.slice(0, bedsToRemoveCount).map((b) => b.id);
                        if (bedIdsToDelete.length > 0) {
                            await tx.bed.deleteMany({ where: { id: { in: bedIdsToDelete } } });
                        }
                    }
                }

                return await tx.room.update({
                    where: { id },
                    data: {
                        type,
                        pricePerBed: price,
                        sharing
                    }
                });
            });
        } catch (error) {
            logger.error("Error in RoomService.updateRoom", { error });
            throw error;
        }
    }

    static async deleteBed(bedId: string, userId: string) {
        try {
            logger.info("Deleting bed", { bedId });

            return await prisma.$transaction(async (tx) => {
                const bed = await tx.bed.findUnique({
                    where: { id: bedId },
                    include: { room: true }
                });

                if (!bed) throw new Error("BED_NOT_FOUND");
                if (bed.isOccupied) throw new Error("BED_OCCUPIED");

                await tx.bed.delete({ where: { id: bedId } });

                await tx.room.update({
                    where: { id: bed.roomId },
                    data: { sharing: { decrement: 1 } }
                });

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
