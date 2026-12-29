import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getStandaloneDb, toObjectId } from "@/lib/mongodb-standalone";

export class AuthRepository {
    static async findByEmail(email: string) {
        return prisma.user.findUnique({
            where: { email },
            include: { profile: true }
        });
    }

    static async createUser(data: Prisma.UserCreateInput) {
        const db = await getStandaloneDb();
        const now = new Date();

        const userDoc = {
            name: data.name ?? null,
            email: data.email ?? null,
            password: data.password ?? null,
            image: data.image ?? null,
            role: data.role ?? "CUSTOMER",
            createdAt: now,
            updatedAt: now,
        };

        const userInsert = await db.collection("User").insertOne(userDoc);
        const userId = userInsert.insertedId;

        const profileCreate: Record<string, unknown> =
            (data.profile?.create as Record<string, unknown> | undefined) ||
            {
                fullName: data.name || "User",
                dob: now,
                gender: "Not Specified",
                mobileNumber: "",
                alternateNumber: "",
                permanentAddress: "",
                idType: "Aadhar",
                idNumber: "",
                emergencyContactName: "",
                emergencyContactNumber: "",
                occupation: "",
                collegeOrCompany: "",
                roleOrCourse: "",
                workAddress: "",
            };

        await db.collection("Profile").updateOne(
            { userId: toObjectId(userId.toString()) },
            {
                $set: {
                    ...profileCreate,
                    userId: toObjectId(userId.toString()),
                },
            },
            { upsert: true }
        );

        return prisma.user.findUniqueOrThrow({
            where: { id: userId.toString() },
            include: { profile: true }
        });
    }

    static async updateProfile(userId: string, data: Prisma.ProfileUpdateInput) {
        return prisma.profile.update({
            where: { userId },
            data
        });
    }
}
