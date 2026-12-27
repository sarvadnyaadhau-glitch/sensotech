import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const pairedSensors = pgTable("paired_sensors", {
  id: text("id").primaryKey(),
  pairingHash: text("pairing_hash").notNull(),
  deviceHash: text("device_hash").notNull(),
  ownerId: text("owner_id"),
  farmId: text("farm_id"),
  reading: jsonb("reading"),
  receivedAt: timestamp("received_at", { withTimezone: true }),
});
