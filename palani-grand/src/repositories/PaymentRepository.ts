import prisma from "@/lib/prisma";
import { Prisma, PaymentStatus } from "@prisma/client";
import { getStandaloneDb, toObjectId } from "@/lib/mongodb-standalone";

export class PaymentRepository {
    static async findById(id: string, select?: Prisma.PaymentSelect) {
        return prisma.payment.findUnique({
            where: { id },
            select
        });
    }

    static async count(where?: Prisma.PaymentWhereInput) {
        return prisma.payment.count({ where });
    }

    static async getPaginatedPayments(skip: number, take: number, where?: Prisma.PaymentWhereInput) {
        return prisma.payment.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                amount: true,
                status: true,
                method: true,
                receiptUrl: true,
                createdAt: true,
                booking: {
                    select: {
                        id: true,
                        status: true,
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
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });
    }

    static async findByRazorpayOrderId(orderId: string) {
        return prisma.payment.findFirst({
            where: { razorpayOrderId: orderId }
        });
    }

    static async updateWithRazorpayInfo(orderId: string, paymentId: string, status: PaymentStatus) {
        // Use updateMany for non-unique field to avoid prisma generate locks
        await prisma.payment.updateMany({
            where: { razorpayOrderId: orderId },
            data: {
                razorpayPaymentId: paymentId,
                status,
                updatedAt: new Date()
            }
        });
        return this.findByRazorpayOrderId(orderId);
    }

    static async updateStatus(id: string, status: PaymentStatus) {
        return prisma.payment.update({
            where: { id },
            data: { status }
        });
    }

    static async create(data: any) {
        const createData = {
            bookingId: String(data.bookingId),
            amount: Number(data.amount),
            status: data.status || "PENDING",
            method: data.method,
            transactionId: data.transactionId,
            razorpayOrderId: data.razorpayOrderId,
        };

        try {
            return await prisma.payment.create({
                data: createData
            });
        } catch (error: any) {
            if (error?.code !== "P2031") {
                throw error;
            }

            const db = await getStandaloneDb();
            const now = new Date();
            const result = await db.collection("Payment").insertOne({
                bookingId: toObjectId(createData.bookingId),
                amount: createData.amount,
                status: createData.status,
                method: createData.method,
                transactionId: createData.transactionId || null,
                razorpayOrderId: createData.razorpayOrderId || null,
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

    static async update(id: string, data: Prisma.PaymentUpdateInput) {
        try {
            return await prisma.payment.update({
                where: { id },
                data
            });
        } catch (error: any) {
            if (error?.code !== "P2031") {
                throw error;
            }

            const db = await getStandaloneDb();
            const setData: any = {};

            if ((data as any).amount !== undefined) setData.amount = Number((data as any).amount);
            if ((data as any).status !== undefined) setData.status = (data as any).status;
            if ((data as any).method !== undefined) setData.method = (data as any).method;
            if ((data as any).transactionId !== undefined) setData.transactionId = (data as any).transactionId;
            if ((data as any).razorpayOrderId !== undefined) setData.razorpayOrderId = (data as any).razorpayOrderId;
            if ((data as any).razorpayPaymentId !== undefined) setData.razorpayPaymentId = (data as any).razorpayPaymentId;
            setData.updatedAt = new Date();

            await db.collection("Payment").updateOne(
                { _id: toObjectId(String(id)) },
                { $set: setData }
            );

            return prisma.payment.findUnique({
                where: { id }
            });
        }
    }
}
