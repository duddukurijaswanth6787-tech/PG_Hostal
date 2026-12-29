import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export class AuditRepository {
    static async create(data: Prisma.AuditLogUncheckedCreateInput) {
        return prisma.auditLog.create({ 
            data: {
                action: data.action,
                details: data.details,
                entityType: data.entityType,
                entityId: data.entityId,
                userId: data.userId
            }
        });
    }

    static async count(where?: Prisma.AuditLogWhereInput) {
        return prisma.auditLog.count({ where });
    }

    static async findMany(skip: number, take: number, where?: Prisma.AuditLogWhereInput) {
        return prisma.auditLog.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: "desc" },
            include: {
                user: {
                    select: { name: true, email: true }
                }
            }
        });
    }
}
