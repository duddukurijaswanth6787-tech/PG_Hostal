import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ApiResponse } from "@/lib/api-response";
import { PaymentService } from "@/services/PaymentService";

export async function GET(_: Request, { params }: { params: { id: string } }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "OWNER") {
            return ApiResponse.forbidden();
        }

        const userId = params.id;
        if (!userId) {
            return ApiResponse.error("User ID missing", 400);
        }

        const detail = await PaymentService.getUserPaymentsDetail(userId);
        return ApiResponse.success(detail, "User payments fetched");
    } catch (error: unknown) {
        const err = error as { message?: string };
        return ApiResponse.internalError(err?.message);
    }
}

