import { z } from "zod";

/**
 * Checks if a string is a valid record ID (CUID, UUID, or 24-char hex).
 */
export function isValidObjectId(id: string | undefined | null): boolean {
    if (!id) return false;
    return /^[a-zA-Z0-9_-]{8,64}$/.test(id);
}

/**
 * Basic email format validation.
 */
export function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Sanitizes input strings by trimming whitespace and escaping basic HTML characters
 * to prevent simple XSS. Note: React already escapes by default, but this adds extra layer.
 */
export function sanitizeString(str: string): string {
    if (typeof str !== 'string') return '';
    return str.trim()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// --- Zod Validation Schemas ---

export const SignupSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(2),
});

export const BookingRequestSchema = z.object({
    roomId: z.string(),
    fullName: z.string(),
    dob: z.string().optional(),
    gender: z.string(),
    mobile: z.string(),
    alternateMobile: z.string().optional(),
    address: z.string(),
    idType: z.string(),
    idNumber: z.string(),
    emergencyName: z.string(),
    emergencyNumber: z.string(),
    occupation: z.string(),
    company: z.string().optional(),
    role: z.string().optional(),
    workAddress: z.string().optional(),
});

export const BookingAssignSchema = z.object({
    bookingId: z.string(),
    bedId: z.string(),
    rentAmount: z.number().positive(),
});

export const BookingModifySchema = z.object({
    bookingId: z.string(),
    currentBedId: z.string(),
    newBedId: z.string(),
    newAmount: z.number().positive(),
    nextDueDate: z.string().optional(),
    nextPaymentAmount: z.number().min(0).optional(),
});

export const BookingVacateSchema = z.object({
    bookingId: z.string(),
    bedId: z.string(),
});

export const NoticeCreateSchema = z.object({
    title: z.string().min(1),
    content: z.string().min(1),
    type: z.enum(["INFO", "ALERT", "SUCCESS", "WARNING"]).optional(),
});

export const ComplaintUpdateSchema = z.object({
    id: z.string(),
    status: z.enum(["PENDING", "IN_PROGRESS", "RESOLVED"]),
});

export const PaymentVerifySchema = z.object({
    razorpay_order_id: z.string(),
    razorpay_payment_id: z.string(),
    razorpay_signature: z.string(),
});

export const SplitPaymentSchema = z.object({
    paymentId: z.string(),
    cashAmount: z.number().min(0),
    onlineAmount: z.number().min(0),
});
