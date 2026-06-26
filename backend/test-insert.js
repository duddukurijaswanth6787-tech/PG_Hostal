const { MongoClient, ObjectId } = require("mongodb");
const uri = "mongodb://localhost:27017/palani_grand?directConnection=true&authSource=admin";
const mongoClient = new MongoClient(uri);

async function run() {
    try {
        await mongoClient.connect();
        const db = mongoClient.db("palani_grand");
        
        // Use a dummy valid floorId
        // find a floor first
        const floor = await db.collection("Floor").findOne();
        if (!floor) {
            console.log("No floor found");
            return;
        }

        const roomDoc = {
            floorId: floor._id,
            number: "101",
            type: "NON_AC",
            sharing: 3,
            pricePerBed: 8500,
        };
        const roomResult = await db.collection("Room").insertOne(roomDoc);
        const roomId = roomResult.insertedId;

        const bedDocs = [];
        for (let i = 0; i < 3; i++) {
            const bedLetter = String.fromCharCode(65 + i);
            bedDocs.push({
                roomId: roomId,
                number: `${"101"}-${bedLetter}`,
                isOccupied: false,
            });
        }
        await db.collection("Bed").insertMany(bedDocs);
        
        console.log("Insert Success!");
        
        // clean up
        await db.collection("Bed").deleteMany({ roomId: roomId });
        await db.collection("Room").deleteOne({ _id: roomId });
    } catch (e) {
        console.error("Test Error:", e);
    } finally {
        await mongoClient.close();
    }
}
run();
