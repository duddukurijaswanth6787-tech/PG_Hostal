const express = require("express");
const router = express.Router();
const { MongoClient } = require("mongodb");
const { verifyToken, requireOwner } = require("../../middleware/auth");

const uri = process.env.DATABASE_URL;
const mongoClient = new MongoClient(uri);

// Apply authentication and role blocks to all routes in this router
router.use(verifyToken);
router.use(requireOwner);

// POST /api/owner/floors (Create Floor)
router.post("/", async (req, res) => {
    try {
        const { name, number } = req.body;

        if (!name || number === undefined) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        await mongoClient.connect();
        const db = mongoClient.db("palani_grand");
        const parsedNumber = parseInt(number);
        
        // Prevent duplicate floor numbers
        const existing = await db.collection("Floor").findOne({ number: parsedNumber });
        if (existing) {
            return res.status(400).json({ error: `Floor with number ${parsedNumber} already exists in the database.` });
        }

        // Insert native floor
        const floorDoc = {
            name,
            number: parsedNumber
        };
        
        const result = await db.collection("Floor").insertOne(floorDoc);
        
        return res.json({ 
            success: true, 
            floor: { id: result.insertedId.toString(), ...floorDoc } 
        });
    } catch (error) {
        console.error("Create Floor Error:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = router;
