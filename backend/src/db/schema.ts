import {
  boolean,
  check,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    singletonKey: smallint("singleton_key").notNull().default(1).unique(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 254 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("users_singleton_key_check", sql`${table.singletonKey} = 1`)],
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    refreshTokenHash: text("refresh_token_hash").notNull().unique(),
    accessTokenId: uuid("access_token_id").notNull(),
    rememberMe: boolean("remember_me").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("auth_sessions_expiry_check", sql`${table.expiresAt} > ${table.createdAt}`)],
);

export const workshopSettings = pgTable(
  "workshop_settings",
  {
    singletonKey: smallint("singleton_key").notNull().default(1).primaryKey(),
    workshopName: varchar("workshop_name", { length: 160 }).notNull(),
    taxId: varchar("tax_id", { length: 160 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    whatsapp: varchar("whatsapp", { length: 30 }).notNull(),
    street: varchar("street", { length: 160 }).notNull(),
    streetNumber: varchar("street_number", { length: 30 }).notNull(),
    neighborhood: varchar("neighborhood", { length: 100 }).notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    state: varchar("state", { length: 2 }).notNull(),
    pixKey: varchar("pix_key", { length: 160 }).notNull(),
    beneficiary: varchar("beneficiary", { length: 160 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("workshop_settings_singleton_key_check", sql`${table.singletonKey} = 1`)],
);
