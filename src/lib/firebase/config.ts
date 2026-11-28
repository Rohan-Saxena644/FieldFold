// Direct reads are intentional: Next.js replaces NEXT_PUBLIC references at build time.
export function clientConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim(),
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim(),
  };
}
export function setupStatus() {
  const config = clientConfig();
  return {
    firebase: Boolean(
      config.apiKey && config.authDomain && config.projectId && config.appId,
    ),
    appCheck: Boolean(
      process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY?.trim(),
    ),
    model: process.env.NEXT_PUBLIC_GEMINI_MODEL?.trim() || null,
  };
}
