import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { useRuntimeConfig } from "nuxt/server";

// authKey is HKDF output from a random 32-byte master key, so a fast keyed hash is sufficient
export function hashAuthKey(authKey: string) {
  const { pepper } = useRuntimeConfig();
  return bytesToHex(hmac(sha256, utf8ToBytes(pepper), hexToBytes(authKey)));
}
