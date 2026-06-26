import { BookingRepository } from "@/repositories/BookingRepository";
import logger from "@/lib/logger";
import { sendBookingConfirmationEmail } from "@/lib/mail";
import { NotificationRepository } from "@/repositories/NotificationRepository";
import { PaymentRepository } from "@/repositories/PaymentRepository";

export class BookingService {
    static async getPaginatedBookings(page: number, limit: number, status?: string) {
        try {
            const skip = (page - 1) * limit;
            const where = status ? { status: status as any } : {};

            logger.info("Fetching owner bookings", { page, limit, skip, status });

            const total = await BookingRepository.count(where);
            const bookings = await BookingRepository.getPaginatedBookings(skip, limit, status);

            return {
                data: bookings,
                metadata: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            logger.error("Error in BookingService.getPaginatedBookings", { error, page, limit });
            throw error;
        }
    }

    static async getCustomerPayments(bookingId: string) {
        try {
            logger.info("Fetching customer payments", { bookingId });
            return await BookingRepository.getCustomerPayments(bookingId);
        } catch (error) {
            logger.error("Error fetching customer payments", { error, bookingId });
            throw error;
        }
    }

    static async assignBed(bookingId: string, bedId: string, rentAmount: number) {
        try {
            logger.info("Assigning bed to booking", { bookingId, bedId, rentAmount });

            // 1. Update Booking
            const updatedBooking = await BookingRepository.update(bookingId, {
                bedId: bedId,
                status: "APPROVED",
                rentAmount: parseFloat(rentAmount as any),
                updatedAt: new Date()
            });

            // 2. Mark Bed as occupied
            const { RoomRepository } = require("@/repositories/RoomRepository");
            await RoomRepository.updateBedStatus(bedId, true);

            // 3. Create Notification & Initial Payment Record
            const booking = await BookingRepository.findById(bookingId, {
                user: { include: { profile: true } },
                bed: { include: { room: true } }
            });

            if (booking) {
                const b = booking as any;
                // Initial payment: Rent + Fixed Deposit
                const DEPOSIT_AMOUNT = 2000;
                await PaymentRepository.create({
                    bookingId: bookingId,
                    amount: parseFloat(rentAmount as any) + DEPOSIT_AMOUNT,
                    status: "PENDING",
                    method: "RAZORPAY",
                    createdAt: new Date(),
                    updatedAt: new Date()
                });

                await NotificationRepository.create(
                    booking.userId,
                    `Your booking has been approved! Room ${b.bed?.room?.number}, Bed ${b.bed?.number} has been assigned to you.`
                );

                // 4. Send Email
                try {
                    await sendBookingConfirmationEmail(
                        b.user?.email!,
                        b.user?.profile?.fullName || b.user?.name || "Customer",
                        b.bed?.room?.number || "Assigned",
                        parseFloat(rentAmount as any)
                    );
                } catch (emailError) {
                    logger.error("Email notification failed", { emailError });
                }
            }

            return updatedBooking;
        } catch (error: any) {
            console.error("ASSIGN FULL ERROR:", error);
            console.error("ASSIGN INPUT:", { bookingId, bedId, rentAmount });
            logger.error("Error in BookingService.assignBed", { error });
            throw error;
        }
    }

    static async createBookingRequest(userId: string, roomId: string, profileData: any) {
        const inputData = { userId, roomId, profileData };
        try {
            logger.info("Starting booking request process", { userId, roomId });

            // 1. One booking per user
            const existingBooking = await BookingRepository.findFirst({
                userId,
                status: { in: ["PENDING", "APPROVED", "CONFIRMED"] as any }
            });

            if (existingBooking) {
                logger.warn("Booking request failed: Active booking already exists", { userId, bookingId: existingBooking.id });
                throw new Error("ACTIVE_BOOKING_EXISTS");
            }

            // 2. Room check
            const { RoomRepository } = require("@/repositories/RoomRepository");
            const room = await RoomRepository.findById(roomId, { beds: { where: { isOccupied: false } } });
            
            if (!room) {
                logger.warn("Booking request failed: Room not found", { roomId });
                throw new Error("ROOM_NOT_FOUND");
            }

            // Find an available bed (isOccupied: false)
            const targetBed = room.beds[0];
            if (!targetBed) {
                logger.warn("Booking request failed: No available beds in room", { roomId });
                throw new Error("NO_BEDS_AVAILABLE");
            }

            logger.info("Selected bed for request", { bedId: targetBed.id, roomNumber: room.number });

            const parseDate = (d: any) => {
                if (!d) return new Date();
                const date = new Date(d);
                return isNaN(date.getTime()) ? new Date() : date;
            };

            // 3. Upsert Profile
            try {
                const { UserRepository } = require("@/repositories/UserRepository");
                logger.info("Updating user profile", { userId });
                await UserRepository.upsertProfile(userId, {
                    fullName: profileData.fullName || "User",
                    dob: parseDate(profileData.dob),
                    gender: profileData.gender || "Not Specified",
                    mobileNumber: profileData.mobile || "Not Provided",
                    alternateNumber: profileData.alternateMobile || "",
                    permanentAddress: profileData.address || "Not Provided",
                    idType: profileData.idType || "Aadhar",
                    idNumber: profileData.idNumber || "Not Provided",
                    emergencyContactName: profileData.emergencyName || "Not Provided",
                    emergencyContactNumber: profileData.emergencyNumber || "Not Provided",
                    occupation: profileData.occupation || "Not Provided",
                    collegeOrCompany: profileData.company || "Not Provided",
                    roleOrCourse: profileData.role || "Not Provided",
                    workAddress: profileData.workAddress || ""
                });
            } catch (profileError) {
                logger.error("Failed to update profile during booking", { profileError, userId });
                throw profileError;
            }

            // 4. Create Booking
            logger.info("Creating booking record", { userId, bedId: targetBed.id });
            const newBooking = await BookingRepository.create({
                userId,
                bedId: targetBed.id,
                status: "PENDING",
                rentAmount: room.pricePerBed,
                checkInDate: new Date()
            });

            logger.info("Booking request created successfully", { bookingId: newBooking.id });
            return newBooking;

        } catch (error: any) {
            console.error("FULL ERROR:", error);
            console.error("INPUT DATA:", inputData);
            logger.error("Error in BookingService.createBookingRequest", { error });
            throw error;
        }
    }

    static async modifyBooking(
        bookingId: string,
        currentBedId: string,
        newBedId: string,
        newAmount: number,
        userId: string,
        nextDueDate?: string,
        nextPaymentAmount?: number
    ) {
        try {
            logger.info("Modifying booking", { bookingId, currentBedId, newBedId, newAmount, nextDueDate, nextPaymentAmount });

            const prisma = (await import("@/lib/prisma")).default;

            // 1. Bed change logic
            if (currentBedId !== newBedId) {
                await prisma.bed.update({ where: { id: currentBedId }, data: { isOccupied: false } });

                const newBed = await prisma.bed.findUnique({ where: { id: newBedId } });
                if (newBed?.isOccupied) throw new Error("BED_ALREADY_OCCUPIED");

                await prisma.bed.update({ where: { id: newBedId }, data: { isOccupied: true } });
            }

            // 2. Update Booking
            const data: any = {
                bed: { connect: { id: newBedId } },
                rentAmount: newAmount,
                updatedAt: new Date()
            };

            if (nextDueDate) {
                data.nextDueDate = new Date(nextDueDate);
            }

            if (nextPaymentAmount !== undefined) {
                data.nextPaymentAmount = parseFloat(nextPaymentAmount as any);
            }

            const updated = await prisma.booking.update({
                where: { id: bookingId },
                data
            });

            const { AuditService } = require("./AuditService");
            await AuditService.logAction({
                action: "BOOKING_MODIFIED",
                details: `Booking ${bookingId} updated: Bed ${newBedId}, Rent ${newAmount}${nextDueDate ? `, Next Due ${nextDueDate}` : ''}`,
                entityType: "BOOKING",
                entityId: bookingId,
                userId
            });

            return updated;
        } catch (error) {
            logger.error("Error in BookingService.modifyBooking", { error });
            throw error;
        }
    }

    static async vacateBooking(bookingId: string, bedId: string, userId: string) {
        try {
            logger.info("Vacating booking", { bookingId, bedId });

            const prisma = (await import("@/lib/prisma")).default;

            await prisma.bed.update({ where: { id: bedId }, data: { isOccupied: false } });

            const updated = await prisma.booking.update({
                where: { id: bookingId },
                data: { status: "CHECKED_OUT", updatedAt: new Date() }
            });

            const { AuditService } = require("./AuditService");
            await AuditService.logAction({
                action: "BOOKING_VACATED",
                details: `Booking ${bookingId} vacated bed ${bedId}`,
                entityType: "BOOKING",
                entityId: bookingId,
                userId
            });

            return updated;
        } catch (error) {
            logger.error("Error in BookingService.vacateBooking", { error });
            throw error;
        }
    }
}
