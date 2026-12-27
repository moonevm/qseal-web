import { defineHandler, readValidatedBody } from "nuxt/server";
import { z } from "zod";
import { db } from "../../utils/db";
import { hashAuthKey } from "../../utils/hashAuthKey";
import { Users } from "../../database/schemas/Users";
import { Keys } from "#server/database/schemas/Keys.ts";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

const hex = (bytes: number) => z.string().regex(new RegExp(`^[0-9a-f]{${bytes * 2}}$`));

function wrappedKey(publicKeyBytes: number, secretKeyBytes: number) {
  return z.object({
    publicKey: hex(publicKeyBytes),
    iv: hex(12),
    secretKeyWrapped: hex(secretKeyBytes + 16),
  });
}

export default defineHandler(async (event) => {
  const body = await readValidatedBody(
    event,
    z.object({
      authKey: z.string().regex(/^[0-9a-f]{64}$/),
      encryptionKey: wrappedKey(1216, 32), // ml_kem768_x25519
      signatureKey: wrappedKey(2592, 4896), // ml_dsa87
    }),
  );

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
        authKey: hashAuthKey(body.authKey),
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
