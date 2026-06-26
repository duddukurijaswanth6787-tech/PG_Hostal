const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const { MongoClient, ObjectId } = require("mongodb");
const { verifyToken, requireOwner } = require("../../middleware/auth");

const prisma = new PrismaClient();
const uri = process.env.DATABASE_URL;
const mongoClient = new MongoClient(uri);

// Apply authentication and role blocks to all routes in this router
router.use(verifyToken);
router.use(requireOwner);

// POST /api/owner/rooms (Create Room)
router.post("/", async (req, res) => {
    try {
        const { floorId, roomNumber, type, sharing, price } = req.body;

        if (!floorId || !roomNumber || !type || !sharing || !price) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        await mongoClient.connect();
        const db = mongoClient.db("palani_grand");
        
        // 1. Create Room natively
        const roomDoc = {
            floorId: new ObjectId(floorId),
            number: roomNumber,
            type: type,
            sharing: parseInt(sharing),
            pricePerBed: parseFloat(price),
        };
        const roomResult = await db.collection("Room").insertOne(roomDoc);
        const roomId = roomResult.insertedId;

        // 2. Auto-generate Beds natively
        const bedDocs = [];
        for (let i = 0; i < parseInt(sharing); i++) {
            const bedLetter = String.fromCharCode(65 + i); // A, B, C, D...
            bedDocs.push({
                roomId: roomId,
                number: `${roomNumber}-${bedLetter}`,
                isOccupied: false,
            });
        }

        if (bedDocs.length > 0) {
            await db.collection("Bed").insertMany(bedDocs);
        }

        return res.json({ success: true, room: { id: roomId.toString(), ...roomDoc } });
    } catch (error) {
        console.error("Create Room Error:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

// PUT /api/owner/rooms (Update Room)
router.put("/", async (req, res) => {
    try {
        const { id, type, price, sharing } = req.body;

        if (!id) {
            return res.status(400).json({ error: "Missing Room ID" });
        }

        // Prisma reads are safe on standalone Mongo
        const currentRoom = await prisma.room.findUnique({
            where: { id },
            include: { beds: true }
        });

        if (!currentRoom) {
            return res.status(404).json({ error: "Room not found" });
        }

        const newSharing = parseInt(sharing);
        const currentSharing = currentRoom.sharing;

        await mongoClient.connect();
        const db = mongoClient.db("palani_grand");

        if (newSharing !== currentSharing) {
            if (newSharing > currentSharing) {
                const bedsToAdd = newSharing - currentSharing;
                const bedDocs = [];
                for (let i = 0; i < bedsToAdd; i++) {
                    const bedChar = String.fromCharCode(64 + currentSharing + 1 + i);
                    bedDocs.push({
                        number: `${currentRoom.number}-${bedChar}`,
                        roomId: new ObjectId(id),
                        isOccupied: false
                    });
                }
                await db.collection("Bed").insertMany(bedDocs);
            } else {
                const bedsToRemoveCount = currentSharing - newSharing;
                const vacantBeds = currentRoom.beds
                    .filter(bed => !bed.isOccupied)
                    .sort((a, b) => b.number.localeCompare(a.number)); 

                if (vacantBeds.length < bedsToRemoveCount) {
                    return res.status(400).json({
                        error: `Cannot reduce sharing to ${newSharing}. Room has ${currentRoom.beds.length - vacantBeds.length} occupied beds.`
                    });
                }

                const bedsToDelete = vacantBeds.slice(0, bedsToRemoveCount);
                const bedIds = bedsToDelete.map(b => new ObjectId(b.id));
                await db.collection("Bed").deleteMany({ _id: { $in: bedIds } });
            }
        }

        await db.collection("Room").updateOne(
            { _id: new ObjectId(id) },
            { $set: { type, pricePerBed: parseFloat(price), sharing: newSharing } }
        );

        return res.json({ success: true });
    } catch (error) {
        console.error("Update Room Error:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

// DELETE /api/owner/rooms/:id (Delete Room)
router.delete("/:id", async (req, res) => {
    try {
        const roomId = req.params.id;

        if (!roomId) {
            return res.status(400).json({ error: "Room ID missing" });
        }

        const room = await prisma.room.findUnique({
            where: { id: roomId },
            include: { beds: { include: { bookings: true } } }
        });

        if (!room) {
            return res.status(404).json({ error: "Room not found" });
        }

        const occupiedBeds = room.beds.filter(bed => bed.isOccupied);

        if (occupiedBeds.length > 0) {
            return res.status(400).json({
                error: `Cannot delete room. ${occupiedBeds.length} bed(s) are currently occupied.`
            });
        }

        await mongoClient.connect();
        const db = mongoClient.db("palani_grand");

        await db.collection("Bed").deleteMany({ roomId: new ObjectId(roomId) });
        await db.collection("Room").deleteOne({ _id: new ObjectId(roomId) });

        return res.json({ success: true, message: "Room deleted successfully" });
    } catch (error) {
        console.error("Delete Room Error:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = router;
