import "server-only";

import env from "@/env";
import { SITE_CONFIG } from "@/lib/config/site";

export class IntegrationDisabledError extends Error {
  constructor(integration: "emailAuth" | "billing" | "uploads") {
    super(`The ${integration} integration is disabled.`);
    this.name = "IntegrationDisabledError";
  }
}

function requireValue(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`${name} is required for the enabled integration.`);
  }
  return value;
}

export function getEmailConfig() {
  if (!SITE_CONFIG.features.emailAuth) {
    throw new IntegrationDisabledError("emailAuth");
  }

  const provider =
    env.EMAIL_PROVIDER ??
    (env.SEQUENZY_API_KEY && !env.RESEND_API_KEY ? "sequenzy" : "resend");

  if (provider === "sequenzy") {
    return {
      provider: "sequenzy" as const,
      apiKey: requireValue(env.SEQUENZY_API_KEY, "SEQUENZY_API_KEY"),
      from: requireValue(env.SEQUENZY_EMAIL_FROM, "SEQUENZY_EMAIL_FROM"),
      apiUrl: env.SEQUENZY_API_URL,
    };
  }

  return {
    apiKey: requireValue(env.RESEND_API_KEY, "RESEND_API_KEY"),
    from: requireValue(env.RESEND_EMAIL_FROM, "RESEND_EMAIL_FROM"),
  };
}

export function getBillingConfig() {
  if (!SITE_CONFIG.features.billing) {
    throw new IntegrationDisabledError("billing");
  }

  return {
    apiKey: requireValue(env.STRIPE_SECRET_KEY, "STRIPE_SECRET_KEY"),
    environment: env.STRIPE_ENVIRONMENT,
    webhookSecret: requireValue(
      env.STRIPE_WEBHOOK_SECRET,
      "STRIPE_WEBHOOK_SECRET",
    ),
  };
}

export function getUploadConfig() {
  if (!SITE_CONFIG.features.uploads) {
    throw new IntegrationDisabledError("uploads");
  }

  return {
    endpoint: requireValue(env.R2_ENDPOINT, "R2_ENDPOINT"),
    accessKeyId: requireValue(env.R2_ACCESS_KEY_ID, "R2_ACCESS_KEY_ID"),
    secretAccessKey: requireValue(
      env.R2_SECRET_ACCESS_KEY,
      "R2_SECRET_ACCESS_KEY",
    ),
    bucketName: requireValue(env.R2_BUCKET_NAME, "R2_BUCKET_NAME"),
  };
}

export function getUploadCleanupSecret() {
  if (!SITE_CONFIG.features.uploads) {
    throw new IntegrationDisabledError("uploads");
  }
  return requireValue(env.UPLOAD_CLEANUP_SECRET, "UPLOAD_CLEANUP_SECRET");
}
