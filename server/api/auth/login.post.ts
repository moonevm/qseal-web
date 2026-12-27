import { defineHandler, readValidatedBody } from "nuxt/server";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../utils/db";
import { hashAuthKey } from "../../utils/hashAuthKey";
import { Users } from "../../database/schemas/Users";

export default defineHandler(async (event) => {
  const body = await readValidatedBody(
    event,
    z.object({
      authKey: z.string().regex(/^[0-9a-f]{64}$/),
    }),
  );

  const [account] = await db
    .select({
      id: Users.id,
    })
    .from(Users)
    .where(and(eq(Users.authKey, hashAuthKey(body.authKey)), isNull(Users.deletedAt)));

  if (!account)
    throw createError({ statusCode: 404, statusMessage: "No account found with that key" });

  await setUserSession(event, {
    user: {
      id: account.id,
    },
  });

  return {};
});
