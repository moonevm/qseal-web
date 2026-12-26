<template>
  <UCard class="mx-auto mt-16 max-w-md">
    <template #header>
      <h1 class="text-lg font-semibold">Dashboard</h1>
    </template>
    <p v-for="key in keys" :key="key.id" class="truncate">
      {{ key.secretKey }}
    </p>
  </UCard>
</template>
<script setup lang="ts">
import { get } from "idb-keyval";

const { unwrapSecretKey } = useCrypto();

definePageMeta({
  middleware: "auth",
});

const keys = shallowRef<
  | null
  | {
      id: string;
      publicKey: string;
      fingerprint: string;
      secretKey: string;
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

  const wrapKey = await get("wrap_key");
  if (!wrapKey) return;

  keys.value = encrypted.map((e) => ({
    id: e.id,
    publicKey: e.publicKey,
    fingerprint: e.fingerprint,
    secretKey: unwrapSecretKey(wrapKey, e.secretKeyWrapped, e.iv),
  }));
});
</script>
