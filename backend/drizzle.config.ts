/// <reference types="node" />

import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

dotenv.config({
  path: [".env.local", ".env.development", ".env.development.local", ".env"],
});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL not defined.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./migrations",
  dbCredentials: {
    url: databaseUrl,
  },
  strict: true,
  verbose: true,
});
