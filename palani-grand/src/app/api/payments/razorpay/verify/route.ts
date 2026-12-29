import { PaymentService } from "@/services/PaymentService";
import { ApiResponse } from "@/lib/api-response";
import logger from "@/lib/logger";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return ApiResponse.error("Missing parameters", 400);
        }

        await PaymentService.verifyRazorpayPayment(
            razorpay_order_id, 
            razorpay_payment_id, 
            razorpay_signature
        );

        return ApiResponse.success(null, "Payment verified successfully");
    } catch (error: unknown) {
        logger.error("Razorpay Verify API Error", { error });
        
        const err = error as { message?: string };
        if (err?.message === "Invalid signature") {
            return ApiResponse.error(err.message, 400);
        }
        
        return ApiResponse.internalError();
    }
}
