<template>
  <UCard class="mx-auto mt-16 max-w-md">
    <template #header>
      <h1 class="text-lg font-semibold">Account Creation</h1>
    </template>
    <p
      class="min-h-14 rounded-md bg-elevated p-4 text-center font-mono font-semibold mb-5 truncate"
    >
      {{ masterKey && bytesToHex(masterKey) }}
    </p>
    <UButton block class="mb-5" @click="copy" :disabled="!masterKey">{{
      copied ? "Copied" : "Copy"
    }}</UButton>
    <UAlert
      title="Keep this key safe"
      description="This key is your password. Your account has no email, so there's no way to reset it. Because everything is end-to-end encrypted, we can't see your data or recover your account. If you lose this key, we can't help you."
      variant="subtle"
      color="warning"
      class="mb-5"
    />
    <UCheckbox
      required
      label="I acknowledge that I've saved my key and that no one can recover my account without it."
      v-model="checked"
    />
    <UButton
      block
      @click="create"
      class="mt-5"
      :disabled="!checked || !masterKey"
      :loading="loading"
      >Create Account</UButton
    >
    <p v-if="error" class="text-sm text-error mt-1">{{ error }}</p>
    <template #footer>
      <ULink to="/login">Already have an account?</ULink>
    </template>
  </UCard>
</template>
<script setup lang="ts">
import { ml_kem768_x25519 } from "@noble/post-quantum/hybrid.js";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import { bytesToHex, randomBytes } from "@noble/hashes/utils.js";
import { set } from "idb-keyval";
import { fingerprint } from "#shared/utils/crypto/fingerprint.ts";

definePageMeta({
  middleware: "guest",
});

const { deriveAuth, deriveWrap, wrapSecretKey } = useCrypto();

const copied = ref(false);
const checked = ref(false);
const loading = ref(false);
const error = ref<string>();

const { fetch: fetchSession } = useUserSession();

// Keys
const masterKey = ref();
const wrapKey = ref();
const authKey = ref();
const encryptionKey = shallowRef<{
  secretKey: Uint8Array<ArrayBuffer>;
  publicKey: Uint8Array<ArrayBuffer>;
} | null>();
const signatureKey = shallowRef<{
  secretKey: Uint8Array<ArrayBuffer>;
  publicKey: Uint8Array<ArrayBuffer>;
} | null>();

async function copy() {
  copied.value = true;
  await navigator.clipboard.writeText(bytesToHex(masterKey.value));
}

async function create() {
  if (!encryptionKey.value || !signatureKey.value) return;
  loading.value = true;
  try {
    const { iv: encryptionKeyIv, wrappedSecretKey: encryptionSecretKeyWrapped } = wrapSecretKey(
      bytesToHex(wrapKey.value),
      bytesToHex(encryptionKey.value.secretKey),
    );

    const { iv: signatureKeyIv, wrappedSecretKey: signatureSecretKeyWrapped } = wrapSecretKey(
      bytesToHex(wrapKey.value),
      bytesToHex(signatureKey.value.secretKey),
    );

    await $fetch("/api/auth/register", {
      method: "POST",
      body: {
        authKey: bytesToHex(authKey.value),
        encryptionKey: {
          publicKey: bytesToHex(encryptionKey.value.publicKey),
          fingerprint: fingerprint(bytesToHex(encryptionKey.value.publicKey)),
          iv: encryptionKeyIv,
          secretKeyWrapped: encryptionSecretKeyWrapped,
        },
        signatureKey: {
          publicKey: bytesToHex(signatureKey.value.publicKey),
          fingerprint: fingerprint(bytesToHex(signatureKey.value.publicKey)),
          iv: signatureKeyIv,
          secretKeyWrapped: signatureSecretKeyWrapped,
        },
      },
    });
  } catch (e) {
    loading.value = false;
    error.value = e instanceof Error ? e.message : String(e);
    return;
  }
  await set("wrap_key", bytesToHex(wrapKey.value));
  await fetchSession();
  await navigateTo("/");
}

onMounted(() => {
  masterKey.value = randomBytes(32);

  encryptionKey.value = ml_kem768_x25519.keygen();
  signatureKey.value = ml_dsa87.keygen();
  wrapKey.value = deriveWrap(masterKey.value);
  authKey.value = deriveAuth(masterKey.value);
});
</script>
