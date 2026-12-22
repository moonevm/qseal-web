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
  },
  css: ["~/assets/css/main.css"],
  devtools: { enabled: true },
});
