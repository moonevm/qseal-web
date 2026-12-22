import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { utf8ToBytes } from "@noble/hashes/utils.js";

export function derive(ikm: Uint8Array, tag: string, length = 32, salt?: string) {
  return hkdf(sha256, ikm, salt ? utf8ToBytes(salt) : undefined, utf8ToBytes(tag), length);
}
