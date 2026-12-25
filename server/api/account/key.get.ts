import { defineHandler, getQuery } from "nuxt/server";
import { db } from "#server/utils/db";
import { Keys } from "#server/database/schemas/Keys.ts";
import { and, eq, isNull } from "drizzle-orm";

export default defineHandler(async (event) => {
  const query = getQuery(event);
  const user = await requireUserSession(event);

  return db
    .select({
      id: Keys.id,
      publicKey: Keys.publicKey,
      fingerprint: Keys.fingerprint,
      iv: Keys.iv,
      secretKeyWrapped: Keys.secretKeyWrapped,
      keyUsage: Keys.keyUsage,
      keyAlgorithm: Keys.keyAlgorithm,
      isPrimary: Keys.isPrimary,
    })
    .from(Keys)
    .where(
      and(
        eq(Keys.userId, user.user.id),
        query.primary ? eq(Keys.isPrimary, true) : undefined,
        isNull(Keys.deletedAt),
      ),
    );
});
