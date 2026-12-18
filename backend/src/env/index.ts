import "dotenv/config";
import { z } from "zod";

const corsOriginSchema = z.url().refine((origin) => new URL(origin).origin === origin, {
  message: "Use somente a origem, sem caminho ou barra final.",
});

const envSchema = z
  .object({
    NODE_ENV: z.enum(["dev", "test", "production"]).default("dev"),
    PORT: z.coerce.number().default(3333),
    DATABASE_URL: z.url().optional(),
    ACCESS_TOKEN_SECRET: z.string().min(32),
    CORS_ORIGINS: z
      .string()
      .optional()
      .transform((value) => value?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [])
      .pipe(z.array(corsOriginSchema)),
  })
  .superRefine((values, context) => {
    if (values.NODE_ENV === "production" && values.CORS_ORIGINS.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["CORS_ORIGINS"],
        message: "Configure ao menos uma origem do frontend em produção.",
      });
    }
  });

const _env = envSchema.safeParse(process.env);

if (_env.success === false) {
  console.error("Invalid enviroment variables", _env.error.format());

  throw new Error("Invalid enviroment variables");
}

export const env = _env.data;
