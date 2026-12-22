<template>
  <UCard class="mx-auto mt-16 max-w-md">
    <template #header>
      <h1 class="text-lg font-semibold">Account Creation</h1>
    </template>
    <p v-for="key in keys" :key="key.id" class="truncate">
      {{ bytesToHex(key.publicKey) }}
    </p>
    <template #footer>
      <ULink to="/register">Already have an account?</ULink>
    </template>
  </UCard>
</template>
<script setup lang="ts">
import { gcm } from "@noble/ciphers/aes.js";
import { get } from "idb-keyval";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

definePageMeta({
  middleware: "auth",
});

const keys = shallowRef<
  | null
  | {
      id: string;
      publicKey: Uint8Array;
      fingerprint: Uint8Array;
      secretKey: Uint8Array;
    }[]
>(null);

onMounted(async () => {
  const encrypted = await $fetch<
    Array<{
      id: string;
      publicKey: string;
      fingerprint: string;
      iv: string;
      secretKeyWrapped: string;
      isPrimary: boolean;
    }>
  >("/api/account/key", {
    method: "GET",
  });
  console.log(encrypted.map((e) => e.iv));

  const wrapKey = await get("wrap_key");
  if (!wrapKey) return;

  keys.value = encrypted.map((e) => ({
    id: e.id,
    publicKey: hexToBytes(e.publicKey),
    fingerprint: hexToBytes(e.fingerprint),
    secretKey: gcm(wrapKey, hexToBytes(e.iv)).decrypt(hexToBytes(e.secretKeyWrapped)),
  }));
  console.log(encrypted);
});
</script>
