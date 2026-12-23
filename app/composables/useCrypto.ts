import { derive } from "~/utils/crypto/derive.ts";
import { bytesToHex, hexToBytes, randomBytes } from "@noble/hashes/utils.js";
import { gcm } from "@noble/ciphers/aes.js";

export const useCrypto = () => {
  function deriveWrap(key: Uint8Array) {
    return derive(key, "v1/wrap");
  }

  function deriveAuth(key: Uint8Array) {
    return derive(key, "v1/auth");
  }

  function wrapSecretKey(wrapKey: string, secretKey: string) {
    const iv = randomBytes(12);
    const cipher = gcm(hexToBytes(wrapKey), iv);
    const wrappedSecretKey = cipher.encrypt(hexToBytes(secretKey));

    return {
      iv: bytesToHex(iv),
      wrappedSecretKey: bytesToHex(wrappedSecretKey),
    };
  }

  function unwrapSecretKey(wrapKey: string, wrappedSecretKey: string, iv: string) {
    const cipher = gcm(hexToBytes(wrapKey), hexToBytes(iv));
    return bytesToHex(cipher.decrypt(hexToBytes(wrappedSecretKey)));
  }

  return {
    deriveWrap,
    deriveAuth,
    wrapSecretKey,
    unwrapSecretKey,
  };
};
