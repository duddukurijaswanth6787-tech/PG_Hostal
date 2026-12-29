import { ApiResponse } from "@/lib/api-response";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(_: Request, { params }: { params: { id: string } }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "OWNER") {
            return ApiResponse.forbidden();
        }

        const bedId = params.id;
        if (!bedId) {
            return ApiResponse.error("Bed ID missing", 400);
        }

        const booking = await prisma.booking.findFirst({
            where: {
                bedId,
                status: { in: ["APPROVED", "CONFIRMED"] }
            },
            orderBy: { updatedAt: "desc" },
            select: {
                id: true,
                bedId: true,
                rentAmount: true,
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
        });

        if (!booking) {
            return ApiResponse.success(null, "No active resident");
        }

        return ApiResponse.success(booking, "Resident fetched");
    } catch (error: unknown) {
        const err = error as { message?: string };
        return ApiResponse.internalError(err?.message);
    }
}

