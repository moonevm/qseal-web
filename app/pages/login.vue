<template>
  <UCard class="mx-auto mt-16 max-w-md">
    <template #header>
      <h1 class="text-lg font-semibold">Login</h1>
    </template>
    <UForm ref="form" :schema="schema" :state="state" class="space-y-4" @submit="submit">
      <UFormField
        name="key"
        label="Account key"
        help="The 64-character key you saved when you created your account."
      >
        <UInput
          v-model="state.key"
          class="w-full font-mono"
          size="lg"
          placeholder="Paste your key"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
        />
      </UFormField>
      <UAlert v-if="error" color="error" variant="subtle" :description="error" />
      <UButton type="submit" block loading-auto>Login</UButton>
    </UForm>
    <template #footer>
      <ULink to="/register">Create an account</ULink>
    </template>
  </UCard>
</template>
<script lang="ts" setup>
import type { FormSubmitEvent } from "@nuxt/ui";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";
import { set } from "idb-keyval";
import { z } from "zod";

definePageMeta({
  middleware: "guest",
});

const { deriveAuth, deriveWrap } = useCrypto();
const { fetch: fetchSession } = useUserSession();

// Accepts the key as shown at sign-up; spaces, dashes and upper case are tolerated
const schema = z.object({
  key: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, "").toLowerCase())
    .pipe(
      z
        .string()
        .min(1, "Enter your account key.")
        .regex(/^[0-9a-f]*$/, "The key can only contain the digits 0-9 and the letters a-f.")
        .length(64, "The key must be 64 characters long."),
    ),
});

type Schema = z.output<typeof schema>;

const form = useTemplateRef("form");
const state = reactive({ key: "" });
const error = ref<string>();

async function submit(event: FormSubmitEvent<Schema>) {
  error.value = undefined;

  const masterKey = hexToBytes(event.data.key);
  const authKey = deriveAuth(masterKey);
  const wrapKey = deriveWrap(masterKey);

  try {
    await $fetch("/api/auth/login", {
      method: "POST",
      body: { authKey: bytesToHex(authKey) },
    });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404) {
      form.value?.setErrors(
        [{ name: "key", message: "No account found with this key. Check it and try again." }],
        "key",
      );
    } else if (status === undefined) {
      error.value = "Can't reach the server. Check your connection and try again.";
    } else {
      error.value = "Something went wrong while signing in. Please try again.";
    }
    return;
  }

  await set("wrap_key", bytesToHex(wrapKey));

  await fetchSession();
  await navigateTo("/");
}
</script>
