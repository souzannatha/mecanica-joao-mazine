import Fastify from "fastify";

export const app = Fastify({ logger: true });

app.get("/api/v1/health", async () => ({ status: "ok" }));
