import { betterAuth } from "better-auth";
import { admin, magicLink } from "better-auth/plugins";
import {
  mockGitHub,
  mockGoogle,
  mockLinkedIn,
} from "@mockatoo/connect-better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import * as tables from "@/database/tables";
import env from "@/env";
import { db } from "@/database";
import { sendMagicLink } from "@/emails/magic-link";
import { APP_NAME } from "@/lib/config/constants";
import { SITE_CONFIG } from "@/lib/config/site";
import { AUTH_BANNED_MESSAGE } from "./feedback";
import { MAGIC_LINK_TTL_SECONDS } from "./constants";
import { providerConfigs } from "./providers";
import { authSchema } from "@/schemas/auth.schema";

// Dynamically build social providers based on environment variables
const useMockSocialProviders =
  process.env.NODE_ENV !== "production" || process.env.PLAYWRIGHT === "true";
const socialProviders: Record<
  string,
  { clientId: string; clientSecret: string }
> = {};

// Build social providers object based on available environment variables using unified configuration.
providerConfigs.forEach(({ name, clientIdKey, clientSecretKey }) => {
  const clientId = env[clientIdKey];
  const clientSecret = env[clientSecretKey];

  if (clientId && clientSecret) {
    socialProviders[name] = {
      clientId: clientId as string,
      clientSecret: clientSecret as string,
    };
  } else if (useMockSocialProviders && !clientId && !clientSecret) {
    socialProviders[name] = {
      clientId: "mockatoo",
      clientSecret: "mockatoo-secret",
    };
  }
});

const mockPlugins = !useMockSocialProviders
  ? []
  : [
      ...(socialProviders.google &&
      !env.GOOGLE_CLIENT_ID &&
      !env.GOOGLE_CLIENT_SECRET
        ? [mockGoogle(socialProviders.google)]
        : []),
      ...(socialProviders.github &&
      !env.GITHUB_CLIENT_ID &&
      !env.GITHUB_CLIENT_SECRET
        ? [mockGitHub(socialProviders.github)]
        : []),
      ...(socialProviders.linkedin &&
      !env.LINKEDIN_CLIENT_ID &&
      !env.LINKEDIN_CLIENT_SECRET
        ? [mockLinkedIn(socialProviders.linkedin)]
        : []),
    ];

export const auth = betterAuth({
  appName: APP_NAME,
  baseURL: env.NEXT_PUBLIC_APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.NEXT_PUBLIC_APP_URL],
  onAPIError: {
    errorURL: `${env.NEXT_PUBLIC_APP_URL}/login`,
  },
  logger: {
    disabled: process.env.NODE_ENV === "production",
    level: "debug",
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    cookieCache: {
      enabled: true,
    },
    additionalFields: {},
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
      },
    },
  },
  socialProviders,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      ...tables,
    },
    usePlural: true,
  }),
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google", "github", "linkedin"],
    },
  },
  plugins: [
    ...mockPlugins,
    ...(SITE_CONFIG.features.emailAuth
      ? [
          magicLink({
            expiresIn: MAGIC_LINK_TTL_SECONDS,
            storeToken: "hashed",
            sendMagicLink: async ({ email, url }, context) => {
              authSchema.parse({ email });
              if (process.env.NODE_ENV === "development") {
                console.log("✨ Magic link: " + url);
              }
              const request = context?.request as Request | undefined;
              await sendMagicLink(email, url, request);
            },
          }),
        ]
      : []),
    admin({
      bannedUserMessage: AUTH_BANNED_MESSAGE,
    }),
  ],
});
