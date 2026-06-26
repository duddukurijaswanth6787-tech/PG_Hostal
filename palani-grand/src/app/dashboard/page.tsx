import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

/**
 * Smart Redirect Dashboard
 * Ensures users land on the correct role-specific dashboard.
 */
export default async function DashboardRedirect() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    if (session.user.role === "OWNER") {
        redirect("/owner/dashboard");
    }

    // Default for Customers / Residents
    redirect("/profile");
}
