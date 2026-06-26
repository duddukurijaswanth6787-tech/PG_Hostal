import { InfrastructureService } from "@/services/InfrastructureService";
import { InfrastructureView } from "@/components/owner/rooms/InfrastructureView";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function OwnerRoomsPage() {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "OWNER") {
        redirect("/auth/login");
    }

    const infrastructure = await InfrastructureService.getHierarchy();

    return (
        <div className="p-4 md:p-10 pb-20 md:pb-10">
            <InfrastructureView initialData={infrastructure} />
        </div>
    );
}
