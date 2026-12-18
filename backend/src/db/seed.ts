import "dotenv/config";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, dbClient } from "./index.ts";
import { users, workshopSettings } from "./schema.ts";

const credentialsSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1).max(120),
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(1),
});

const workshop = {
  workshopName: "JOÃO MAZINE AUTO MECÂNICA",
  taxId: "29.538.221/0001-08 | ALEXANDRE APARECIDO ALVES",
  email: "automecanicajoaomazine@hotmail.com",
  phone: "(43) 3524-3965",
  whatsapp: "(43) 99959-0116",
  street: "Rua Francisco Morato",
  streetNumber: "205",
  neighborhood: "Centro",
  city: "Cornélio Procópio",
  state: "PR",
  pixKey: "29.538.221/0001-08",
  beneficiary: "Alexandre Aparecido Alves",
};

async function seed() {
  const parsed = credentialsSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error("ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD válidos são obrigatórios para executar o seed.");
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;
  const normalizedEmail = ADMIN_EMAIL.toLowerCase();

  await db.transaction(async (transaction) => {
    const [existingAdmin] = await transaction
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.singletonKey, 1))
      .limit(1);

    if (existingAdmin && existingAdmin.email !== normalizedEmail) {
      throw new Error("Já existe um administrador com outro e-mail; o seed não substituirá suas credenciais.");
    }

    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
      await transaction
        .insert(users)
        .values({
          id: randomUUID(),
          singletonKey: 1,
          name: ADMIN_NAME,
          email: normalizedEmail,
          passwordHash,
        })
        .onConflictDoNothing();
    }

    await transaction.insert(workshopSettings).values({ singletonKey: 1, ...workshop }).onConflictDoNothing();
  });

  const [admin] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.singletonKey, 1))
    .limit(1);
  if (admin?.email !== normalizedEmail) {
    throw new Error("Não foi possível confirmar o administrador após o seed.");
  }

  console.log("Seed concluído. Administrador e perfil da oficina estão inicializados.");
}

seed()
  .catch((error: unknown) => {
    console.error("Falha ao executar seed:", error instanceof Error ? error.message : "erro inesperado");
    process.exitCode = 1;
  })
  .finally(async () => {
    await dbClient.end();
  });
