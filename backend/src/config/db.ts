import { MongoClient, type Db } from "mongodb";

let db: Db;

export async function connectDB(): Promise<void> {
  const uri = Deno.env.get("MONGO_URI");
  if (!uri) throw new Error("MONGO_URI environment variable is required");

  const client = new MongoClient(uri);
  await client.connect();
  db = client.db("expense_tracker");

  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("categories").createIndex({ userId: 1 });
  await db.collection("expenses").createIndex({ userId: 1, transactionDate: -1 });
  await db.collection("income").createIndex({ userId: 1, transactionDate: -1 });

  console.log("Connected to MongoDB");
}

export function getDB(): Db {
  if (!db) throw new Error("Database not initialized — call connectDB() first");
  return db;
}
