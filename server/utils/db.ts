import { drizzle } from "drizzle-orm/postgres";
import { useRuntimeConfig } from "nuxt/server";

export const db = drizzle(useRuntimeConfig().databaseUrl);
