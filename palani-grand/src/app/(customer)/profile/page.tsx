
import CustomerLayout from "@/components/customer/CustomerLayout";
import Navbar from "@/components/layout/Navbar";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import ProfileClient from "./ProfileClient";
import { isValidObjectId } from "@/lib/validation";
import { BookingStatus } from "@prisma/client";

export default async function ProfilePage() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    // Check if the user ID is a valid MongoDB ObjectId (24 hex characters)
    // This prevents "Malformed ObjectID" errors if the session is stale or has a CUID
    let profile = null;
    let feeInfo = null;
    if (isValidObjectId(session.user.id)) {
        profile = await prisma.profile.findUnique({
            where: { userId: session.user.id }
        });

        const latestBooking = await prisma.booking.findFirst({
            where: {
                userId: session.user.id,
                status: { in: [BookingStatus.APPROVED, BookingStatus.CONFIRMED] }
            },
            orderBy: { createdAt: "desc" },
            select: {
                checkInDate: true,
                nextDueDate: true,
                nextPaymentAmount: true,
                rentAmount: true,
                status: true
            }
        });

        if (latestBooking) {
            const endDate = latestBooking.nextDueDate ? new Date(latestBooking.nextDueDate) : null;
            let startDate = latestBooking.checkInDate ? new Date(latestBooking.checkInDate) : null;
            if (endDate) {
                startDate = new Date(endDate);
                startDate.setMonth(startDate.getMonth() - 1);
            }

            feeInfo = {
                amount: Number(latestBooking.nextPaymentAmount || latestBooking.rentAmount || 0),
                startDate,
                endDate,
                status: latestBooking.status
            };
        }
    }

    // If profile not found or ID invalid, but we're logged in, 
    // we still show the profile page with basic user info from session

    return (
        <CustomerLayout navbar={<Navbar />} user={session.user}>
            <ProfileClient profile={profile} user={session.user} feeInfo={feeInfo} />
        </CustomerLayout>
    );
}
