import { bindings, defineConfig, defineWorker } from "cf/config";
import { loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const variables = loadEnv(
    mode ?? process.env.NODE_ENV ?? "development",
    process.cwd(),
    "",
  );

  return {
    worker: defineWorker({
      name: "career-gap",
      entrypoint: "vinext/server/fetch-handler",
      compatibilityDate: "2026-12-31",
      compatibilityFlags: ["nodejs_compat"],
      assets: {
        htmlHandling: "none",
        notFoundHandling: "none",
        runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
      },
      env: {
        ASSETS: bindings.assets(),
        FIREBASE_PROJECT_ID: bindings.text(
          variables.FIREBASE_PROJECT_ID ||
            variables.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
            "",
        ),
        NEXT_PUBLIC_FIREBASE_API_KEY: bindings.text(
          variables.NEXT_PUBLIC_FIREBASE_API_KEY || "",
        ),
        FIREBASE_CLIENT_EMAIL: bindings.secret(),
        FIREBASE_PRIVATE_KEY: bindings.secret(),
        FIREBASE_AUTH_EMULATOR_HOST: bindings.text(
          variables.FIREBASE_AUTH_EMULATOR_HOST || "",
        ),
        FIRESTORE_EMULATOR_HOST: bindings.text(
          variables.FIRESTORE_EMULATOR_HOST || "",
        ),
      },
    }),
  };
});
