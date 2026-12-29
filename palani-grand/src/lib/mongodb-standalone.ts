import { Db, MongoClient, ObjectId } from "mongodb";

let client: MongoClient | null = null;
let dbConnection: Db | null = null;

export async function getStandaloneDb() {
    if (dbConnection) return dbConnection;

    const uri = process.env.DATABASE_URL;
    if (!uri) {
        throw new Error("DATABASE_URL environment variable is not set");
    }

    if (!client) {
        client = new MongoClient(uri);
    }

    await client.connect();
    // Extract DB name from URI or use default
    const dbName = uri.split('/').pop()?.split('?')[0] || "palani_grand";
    dbConnection = client.db(dbName);
    return dbConnection;
}

export function toObjectId(id: string) {
    return new ObjectId(id);
}
