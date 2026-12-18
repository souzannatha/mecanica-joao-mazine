import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
  numeric,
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

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    address: varchar("address", { length: 200 }),
    city: varchar("city", { length: 100 }),
    state: varchar("state", { length: 2 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("customers_name_idx").on(table.name), index("customers_phone_idx").on(table.phone)],
);

export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    car: varchar("car", { length: 100 }).notNull(),
    plate: varchar("plate", { length: 10 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("vehicles_customer_id_idx").on(table.customerId),
    index("vehicles_plate_idx").on(table.plate),
    unique("vehicles_id_customer_id_unique").on(table.id, table.customerId),
  ],
);

export const quotes = pgTable(
  "quotes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    number: serial("number").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id").notNull(),
    customerName: varchar("customer_name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    address: varchar("address", { length: 200 }),
    city: varchar("city", { length: 100 }),
    state: varchar("state", { length: 2 }),
    car: varchar("car", { length: 100 }).notNull(),
    plate: varchar("plate", { length: 10 }).notNull(),
    includeNotes: boolean("include_notes").notNull().default(false),
    notes: text("notes").notNull().default(""),
    subtotal: bigint("subtotal", { mode: "number" }).notNull().default(0),
    total: bigint("total", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("quotes_customer_created_at_idx").on(table.customerId, table.createdAt),
    index("quotes_vehicle_id_idx").on(table.vehicleId),
    foreignKey({
      name: "quotes_vehicle_customer_fk",
      columns: [table.vehicleId, table.customerId],
      foreignColumns: [vehicles.id, vehicles.customerId],
    }).onDelete("cascade"),
    check("quotes_subtotal_nonnegative_check", sql`${table.subtotal} >= 0`),
    check("quotes_total_nonnegative_check", sql`${table.total} >= 0`),
  ],
);

export const quoteItems = pgTable(
  "quote_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    quantity: numeric("quantity", { precision: 10, scale: 3, mode: "number" }).notNull(),
    description: varchar("description", { length: 300 }).notNull(),
    unitPrice: bigint("unit_price", { mode: "number" }).notNull(),
    total: bigint("total", { mode: "number" }).notNull(),
  },
  (table) => [
    index("quote_items_quote_id_idx").on(table.quoteId),
    check("quote_items_quantity_positive_check", sql`${table.quantity} > 0`),
    check("quote_items_unit_price_nonnegative_check", sql`${table.unitPrice} >= 0`),
    check("quote_items_total_nonnegative_check", sql`${table.total} >= 0`),
  ],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityType: varchar("entity_type", { length: 20 }).notNull(),
    entityId: uuid("entity_id"),
    action: varchar("action", { length: 40 }).notNull(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "cascade" }),
    quoteId: uuid("quote_id").references(() => quotes.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    changes: jsonb("changes").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_events_entity_created_at_idx").on(table.entityType, table.entityId, table.createdAt),
    index("audit_events_user_created_at_idx").on(table.userId, table.createdAt),
    check(
      "audit_events_entity_check",
      sql`${table.entityType} IN ('customer', 'quote') AND ${table.entityId} IS NOT NULL`,
    ),
  ],
);
