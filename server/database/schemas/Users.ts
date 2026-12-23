import { pgTable } from "drizzle-orm/pg-core";
import { customAlphabet as nanoid } from "nanoid";
import { nolookalikes } from "nanoid-dictionary";
import { timestamps } from "../timestamps.ts";

export const Users = pgTable("users", (e) => ({
  id: e.uuid("id").primaryKey().defaultRandom(),
  authKey: e.text("auth_key").notNull().unique(),
  address: e.char("address", { length: 20 }).$default(nanoid(nolookalikes, 20)).unique(),

  ...timestamps,
}));
