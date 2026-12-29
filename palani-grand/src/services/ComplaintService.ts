import { ComplaintRepository } from "@/repositories/ComplaintRepository";
import logger from "@/lib/logger";
import { AuditService } from "@/services/AuditService";
import { ComplaintStatus } from "@prisma/client";

export class ComplaintService {
    static async getPaginatedComplaints(page: number, limit: number) {
        try {
            const skip = (page - 1) * limit;
            const total = await ComplaintRepository.count();
            const data = await ComplaintRepository.findMany(skip, limit);
            
            return {
                data,
                metadata: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            logger.error("Error in ComplaintService.getPaginatedComplaints", { error });
            throw error;
        }
    }

    static async updateStatus(id: string, status: ComplaintStatus, userId: string) {
        try {
            const updated = await ComplaintRepository.update(id, { status });
            await AuditService.logAction({
                action: `COMPLAINT_STATUS_${status}`,
                details: `Complaint ${id} status updated to ${status}`,
                entityType: "COMPLAINT",
                entityId: id,
                userId
            });
            return updated;
        } catch (error) {
            logger.error("Error in ComplaintService.updateStatus", { error });
            throw error;
        }
    }
}
