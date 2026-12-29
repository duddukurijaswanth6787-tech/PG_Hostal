import prisma from "@/lib/prisma";
import { BookingStatus, Prisma } from "@prisma/client";
import { getStandaloneDb, toObjectId } from "@/lib/mongodb-standalone";

export interface BookingUpdateData {
    bedId?: string | null;
    status?: BookingStatus;
    rentAmount?: number;
    checkInDate?: Date | string;
    checkOutDate?: Date | string;
    nextDueDate?: Date | string;
    nextPaymentAmount?: number;
    updatedAt?: Date | string;
}

export interface BookingCreateData {
    userId?: string;
    bedId?: string;
    status?: BookingStatus;
    rentAmount?: number | null;
    checkInDate?: Date | string | null;
}

export class BookingRepository {
    static async findById(id: string, include?: Prisma.BookingInclude, select?: Prisma.BookingSelect) {
        return prisma.booking.findUnique({
            where: { id },
            ...(include && { include }),
            ...(select && !include && { select })
        });
    }

    static async count(where?: Prisma.BookingWhereInput) {
        return prisma.booking.count({ where });
    }

    static async getPaginatedBookings(skip: number, take: number, status?: string) {
        const where: Prisma.BookingWhereInput = status ? { status: status as BookingStatus } : {};
        return prisma.booking.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                status: true,
                rentAmount: true,
                checkInDate: true,
                checkOutDate: true,
                createdAt: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        profile: {
                            select: {
                                fullName: true,
                                dob: true,
                                gender: true,
                                mobileNumber: true,
                                alternateNumber: true,
                                permanentAddress: true,
                                idType: true,
                                idNumber: true,
                                emergencyContactName: true,
                                emergencyContactNumber: true,
                                occupation: true,
                                collegeOrCompany: true,
                                roleOrCourse: true,
                                workAddress: true,
                            }
                        }
                    }
                },
                bed: {
                    select: {
                        id: true,
                        number: true,
                        room: {
                            select: {
                                id: true,
                                number: true,
                                floor: {
                                    select: {
                                        id: true,
                                        number: true,
                                        name: true
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });
    }

    static async update(id: string, data: BookingUpdateData) {
        try {
            return await prisma.booking.update({
                where: { id },
                data
            });
        } catch (error: unknown) {
            const err = error as { code?: string };
            if (err?.code !== "P2031") {
                throw error;
            }

            const db = await getStandaloneDb();
            const setData: Record<string, unknown> = {};

            if (data.bedId !== undefined) setData.bedId = toObjectId(String(data.bedId));
            if (data.status !== undefined) setData.status = data.status;
            if (data.rentAmount !== undefined) setData.rentAmount = Number(data.rentAmount);
            if (data.checkInDate !== undefined) setData.checkInDate = new Date(data.checkInDate);
            if (data.checkOutDate !== undefined) setData.checkOutDate = new Date(data.checkOutDate);
            if (data.nextDueDate !== undefined) setData.nextDueDate = new Date(data.nextDueDate);
            if (data.nextPaymentAmount !== undefined) setData.nextPaymentAmount = Number(data.nextPaymentAmount);
            setData.updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();

            await db.collection("Booking").updateOne(
                { _id: toObjectId(String(id)) },
                { $set: setData }
            );

            return prisma.booking.findUnique({
                where: { id }
            });
        }
    }

    static async getCustomerPayments(bookingId: string) {
        return prisma.payment.findMany({
            where: { bookingId },
            orderBy: { createdAt: "desc" }
        });
    }

    static async findByStatus(status: string) {
        return prisma.booking.findMany({
            where: { status: status as BookingStatus },
            include: {
                user: {
                    select: {
                        name: true,
                        profile: { select: { fullName: true } }
                    }
                },
                bed: {
                    select: {
                        number: true,
                        room: { select: { number: true } }
                    }
                }
            }
        });
    }

    static async findFirst(where: Prisma.BookingWhereInput) {
        return prisma.booking.findFirst({ where });
    }
    static async createBooking(data: BookingCreateData) {
        const { userId, bedId } = data || {};

        if (!userId || !bedId) {
            throw new Error("Missing required fields: userId or bedId");
        }

        let rentAmount =
            data.rentAmount !== undefined && data.rentAmount !== null
                ? Number(data.rentAmount)
                : undefined;

        // Derive required rentAmount from related Bed -> Room when missing
        if (rentAmount === undefined) {
            const bed = await prisma.bed.findUnique({
                where: { id: String(bedId) },
                select: { room: { select: { pricePerBed: true } } },
            });
            if (!bed?.room) {
                throw new Error("BED_OR_ROOM_NOT_FOUND");
            }
            rentAmount = Number(bed.room.pricePerBed);
        }

        if (!Number.isFinite(rentAmount) || rentAmount <= 0) {
            throw new Error("Invalid field: rentAmount");
        }

        const checkInDate =
            data.checkInDate !== undefined && data.checkInDate !== null
                ? new Date(data.checkInDate)
                : new Date();
        if (Number.isNaN(checkInDate.getTime())) {
            throw new Error("Invalid field: checkInDate");
        }

        const createData = {
            userId: String(userId),
            bedId: String(bedId),
            status: "PENDING" as const,
            rentAmount: Number(rentAmount),
            checkInDate,
        };

        try {
            return await prisma.booking.create({
                data: createData,
            });
        } catch (error: unknown) {
            // Mongo standalone fallback: Prisma can require replica-set transactions (P2031).
            const err = error as { code?: string };
            if (err?.code !== "P2031") {
                throw error;
            }

            const db = await getStandaloneDb();
            const now = new Date();
            const result = await db.collection("Booking").insertOne({
                userId: toObjectId(createData.userId),
                bedId: toObjectId(createData.bedId),
                status: createData.status,
                rentAmount: createData.rentAmount,
                checkInDate: createData.checkInDate,
                createdAt: now,
                updatedAt: now,
            });

            return {
                id: result.insertedId.toString(),
                ...createData,
                createdAt: now,
                updatedAt: now,
            };
        }
    }

    static async create(data: BookingCreateData) {
        return this.createBooking(data);
    }
}
