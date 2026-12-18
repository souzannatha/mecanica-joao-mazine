import { z } from "zod";

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
  rememberMe: z.boolean().default(false),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});
