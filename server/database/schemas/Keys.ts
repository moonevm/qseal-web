import { boolean, pgEnum, pgTable, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { timestamps } from "../timestamps.ts";
import { Users } from "../schemas/Users";

export const KeyAlgorithm = pgEnum("key_algorithm", ["ml_kem768_x25519", "ml_dsa87"]);
export const KeyUsage = pgEnum("key_usage", ["encrypt", "sign"]);

export const Keys = pgTable(
  "keys",
  (e) => ({
    id: e.uuid("id").primaryKey().defaultRandom(),
    userId: e
      .uuid("user_id")
      .notNull()
      .references(() => Users.id, { onDelete: "cascade" }),
    publicKey: e.text("public_key").notNull(),
    fingerprint: e.text("fingerprint").notNull(),
    iv: e.text("iv").notNull().unique(),
    secretKeyWrapped: e.text("secret_key_wrapped").notNull(),
    keyAlgorithm: KeyAlgorithm().notNull(),
    keyUsage: KeyUsage().notNull(),
    isPrimary: boolean("is_primary").notNull().default(false),

    ...timestamps,
  }),
  (t) => [
    uniqueIndex("one_primary_key_per_usage")
      .on(t.userId, t.keyUsage)
      .where(sql`${t.isPrimary} and ${t.deletedAt} is null`),
    uniqueIndex("user_key_fingerprint").on(t.userId, t.fingerprint),
  ],
);
