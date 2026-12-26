import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

// SHA-256 over the raw public key bytes. Keys are transported as hex, sha256 only accepts Uint8Array (bytes)
export function fingerprint(publicKey: string) {
  return bytesToHex(sha256(hexToBytes(publicKey)));
}
