import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env/index.ts";

if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set to initialize the database connection");
}

const client = postgres(env.DATABASE_URL);

export const db = drizzle(client);
export { client as dbClient };
