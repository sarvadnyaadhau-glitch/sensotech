import { pgTable, serial, text, numeric, timestamp, boolean, jsonb, unique } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const sensorReadings = pgTable("sensor_readings", {
  id: serial("id").primaryKey(),
  sensorPath: text("sensor_path").notNull(),
  nitrogen: numeric("nitrogen").notNull(),
  phosphorus: numeric("phosphorus").notNull(),
  potassium: numeric("potassium").notNull(),
  moisture: numeric("moisture").notNull(),
  ph: numeric("ph").notNull(),
  temperature: numeric("temperature").notNull(),
  ec: numeric("ec").notNull(),
  
  measuredAt: timestamp("measured_at", { withTimezone: true }),
  receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
  hardwareTimestamp: boolean("hardware_timestamp").notNull().default(false),
  
  rawPayload: jsonb("raw_payload"),
}, (table) => ({
  uniqueReading: unique("unique_reading").on(table.sensorPath, table.measuredAt),
}));

export type SensorReading = typeof sensorReadings.$inferSelect;
