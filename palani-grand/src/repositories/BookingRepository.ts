import prisma from "@/lib/prisma";
import { BookingStatus, Prisma } from "@prisma/client";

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
        return prisma.booking.update({
            where: { id },
            data
        });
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

        return prisma.booking.create({
            data: createData,
        });
    }

    static async create(data: BookingCreateData) {
        return this.createBooking(data);
    }
}
