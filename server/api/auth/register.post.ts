import { defineHandler, readValidatedBody, useRuntimeConfig } from "nuxt/server";
import { z } from "zod";
import { db } from "../../utils/db";
import { Users } from "../../database/schemas/Users";
import { hmac } from "@noble/hashes/hmac.js";
import { Keys } from "#server/database/schemas/Keys.ts";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";

export default defineHandler(async (event) => {
  const body = await readValidatedBody(
    event,
    z.object({
      authKey: z.string(),
      encryptionKey: z.object({
        publicKey: z.string(),
        iv: z.string(),
        secretKeyWrapped: z.string(),
      }),

      signatureKey: z.object({
        publicKey: z.string(),
        iv: z.string(),
        secretKeyWrapped: z.string(),
      }),
    }),
  );

  const { pepper } = useRuntimeConfig();

  function keyObject(key: { publicKey: string; iv: string; secretKeyWrapped: string }) {
    return {
      publicKey: key.publicKey,
      iv: key.iv,
      secretKeyWrapped: key.secretKeyWrapped,
      fingerprint: bytesToHex(sha256(hexToBytes(key.publicKey))), // Keys are transported as hex, sha256 only accepts Uint8Array (bytes)
    };
  }

  const { account } = await db.transaction(async (tx) => {
    const [account] = await tx
      .insert(Users)
      .values({
        // authKey is HKDF output from a random 32-byte master key, so a fast keyed hash is sufficient
        authKey: bytesToHex(hmac(sha256, utf8ToBytes(pepper), hexToBytes(body.authKey))),
      })
      .onConflictDoNothing()
      .returning({
        id: Users.id,
      });

    if (!account) return tx.rollback();

    const encryptionKey = body.encryptionKey;
    const signatureKey = body.signatureKey;

    // Encryption Key
    await tx.insert(Keys).values([
      {
        ...keyObject({
          publicKey: encryptionKey.publicKey,
          iv: encryptionKey.iv,
          secretKeyWrapped: encryptionKey.secretKeyWrapped,
        }),
        userId: account.id,
        isPrimary: true,

        keyAlgorithm: "ml_kem768_x25519",
        keyUsage: "encrypt",
      },
    ]);

    // Signature Key
    await tx.insert(Keys).values([
      {
        ...keyObject({
          publicKey: signatureKey.publicKey,
          iv: signatureKey.iv,
          secretKeyWrapped: signatureKey.secretKeyWrapped,
        }),
        userId: account.id,
        isPrimary: true,

        keyAlgorithm: "ml_dsa87",
        keyUsage: "sign",
      },
    ]);

    return { account };
  });

  if (!account) throw createError("Account Already Exists");

  await setUserSession(event, {
    user: {
      id: account.id,
    },
  });

  return {};
});
