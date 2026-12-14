import env from "@/env";

export type SocialProvider = "google" | "github" | "linkedin";

/**
 * Configuration for social providers with their environment variable keys
 */
export const providerConfigs: {
  name: SocialProvider;
  clientIdKey: keyof typeof env;
  clientSecretKey: keyof typeof env;
}[] = [
  {
    name: "google",
    clientIdKey: "GOOGLE_CLIENT_ID",
    clientSecretKey: "GOOGLE_CLIENT_SECRET",
  },
  {
    name: "github",
    clientIdKey: "GITHUB_CLIENT_ID",
    clientSecretKey: "GITHUB_CLIENT_SECRET",
  },
  {
    name: "linkedin",
    clientIdKey: "LINKEDIN_CLIENT_ID",
    clientSecretKey: "LINKEDIN_CLIENT_SECRET",
  },
];

/**
 * Get available social providers based on environment variables
 * This function checks which social login providers have both CLIENT_ID and CLIENT_SECRET configured
 */
export function getAvailableSocialProviders(): SocialProvider[] {
  const useMockSocialProviders =
    process.env.NODE_ENV !== "production" || process.env.PLAYWRIGHT === "true";

  return providerConfigs
    .filter(({ clientIdKey, clientSecretKey }) => {
      const configured = env[clientIdKey] && env[clientSecretKey];
      const mockConfigured =
        useMockSocialProviders && !env[clientIdKey] && !env[clientSecretKey];
      return configured || mockConfigured;
    })
    .map(({ name }) => name);
}
