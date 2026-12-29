import prisma from "@/lib/prisma";
import RoomDetailsClient from "./RoomDetailsClient";
import Navbar from "@/components/layout/Navbar";
import { notFound } from "next/navigation";

export default async function RoomDetailsPage({
    params
}: {
    params: { id: string }
}) {
    const room = await prisma.room.findUnique({
        where: { id: params.id },
        include: {
            beds: true,
            floor: true
        }
    });

    if (!room) {
        notFound();
    }

    return (
        <div className="min-h-screen bg-gray-50/50">
            <Navbar />
            <RoomDetailsClient room={room} />
        </div>
    );
}
