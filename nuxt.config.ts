// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ["@nuxt/ui", "nuxt-auth-utils"],
  compatibilityDate: "2025-07-15",
  app: {
    head: {
      title: "qseal",
    },
  },
  runtimeConfig: {
    databaseUrl: "",
    pepper: "",
    session: {
      maxAge: 60 * 60 * 24, // 1 day: cookie Max-Age and the sealed session's expiry
    },
  },
  css: ["~/assets/css/main.css"],
  devtools: { enabled: true },
});
