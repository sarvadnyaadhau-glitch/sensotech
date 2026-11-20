import {
  pgTable,
  serial,
  text,
  numeric,
  timestamp,
} from "drizzle-orm/pg-core";

export const soilTestRecords = pgTable("soil_test_records", {
  id: serial("id").primaryKey(),

  userId: text("user_id").notNull(),
  farmName: text("farm_name").notNull(),

  nitrogen: numeric("nitrogen").notNull(),
  phosphorus: numeric("phosphorus").notNull(),
  potassium: numeric("potassium").notNull(),
  moisture: numeric("moisture").notNull(),
  temperature: numeric("temperature").notNull(),
  ph: numeric("ph").notNull(),
  ec: numeric("ec").notNull(),

  measuredAt: timestamp("measured_at", {
    withTimezone: true,
  }).notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).defaultNow().notNull(),
});

export type SoilTestRecord = typeof soilTestRecords.$inferSelect;