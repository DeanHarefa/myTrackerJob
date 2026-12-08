import mongoose from "mongoose";

const globalCache = globalThis;
globalCache.mongooseConnection ??= { connection: null, promise: null };

export async function connectToDatabase() {
  const cached = globalCache.mongooseConnection;
  if (cached.connection) return cached.connection;

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not configured");
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGO_URI).then((instance) => instance);
  }

  try {
    cached.connection = await cached.promise;
    return cached.connection;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}
