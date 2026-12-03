import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGODB_DB ?? "exposurf";

// Un seul client par processus : en dev, le hot reload recharge les modules,
// on garde donc la connexion sur globalThis.
const globalForMongo = globalThis as unknown as {
  _exposurfMongo?: Promise<MongoClient>;
};

export function getClient(): Promise<MongoClient> {
  if (!globalForMongo._exposurfMongo) {
    globalForMongo._exposurfMongo = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    })
      .connect()
      .catch((error) => {
        globalForMongo._exposurfMongo = undefined;
        throw error;
      });
  }
  return globalForMongo._exposurfMongo;
}

export async function getDb(): Promise<Db> {
  return (await getClient()).db(dbName);
}
