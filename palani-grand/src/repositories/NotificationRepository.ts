import prisma from "@/lib/prisma";
import { getStandaloneDb, toObjectId } from "@/lib/mongodb-standalone";

export class NotificationRepository {
    static async create(userId: string, message: string) {
        try {
            return await prisma.notification.create({
                data: {
                    userId,
                    message,
                    isRead: false
                }
            });
        } catch (error: unknown) {
            const err = error as { code?: string };
            if (err?.code !== "P2031") {
                throw error;
            }

            const db = await getStandaloneDb();
            const now = new Date();
            const result = await db.collection("Notification").insertOne({
                userId: toObjectId(String(userId)),
                message,
                isRead: false,
                createdAt: now,
            });

            return {
                id: result.insertedId.toString(),
                userId,
                message,
                isRead: false,
                createdAt: now,
            };
        }
    }

    static async getByUserId(userId: string) {
        return prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" }
        });
    }

    static async markAsRead(id: string) {
        return prisma.notification.update({
            where: { id },
            data: { isRead: true }
        });
    }
}
