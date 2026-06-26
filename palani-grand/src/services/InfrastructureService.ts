import prisma from "@/lib/prisma";
import logger from "@/lib/logger";

export class InfrastructureService {
    static async getHierarchy() {
        try {
            logger.info("Fetching infrastructure hierarchy");
            
            return await prisma.floor.findMany({
                orderBy: { number: "asc" },
                select: {
                    id: true,
                    number: true,
                    name: true,
                    rooms: {
                        orderBy: { number: "asc" },
                        select: {
                            id: true,
                            number: true,
                            type: true,
                            sharing: true,
                            pricePerBed: true,
                            beds: {
                                orderBy: { number: "asc" },
                                select: {
                                    id: true,
                                    number: true,
                                    isOccupied: true,
                                    bookings: {
                                        where: { status: { in: ["APPROVED", "CONFIRMED"] } },
                                        take: 1,
                                        orderBy: { createdAt: 'desc' },
                                        select: {
                                            id: true,
                                            rentAmount: true,
                                            bedId: true,
                                            user: {
                                                select: {
                                                    id: true,
                                                    name: true,
                                                    email: true,
                                                    profile: {
                                                        select: {
                                                            fullName: true,
                                                            mobileNumber: true,
                                                            occupation: true,
                                                            collegeOrCompany: true,
                                                            permanentAddress: true,
                                                            idType: true,
                                                            idNumber: true
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                        },
                    },
                },
            });
        } catch (error) {
            logger.error("Error in InfrastructureService.getHierarchy", { error });
            throw error;
        }
    }
}
