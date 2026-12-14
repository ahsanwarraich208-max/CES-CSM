import "server-only";

export function isLocalDemoMode() {
  return process.env.LOCAL_DEMO_MODE === "true";
}

export function isDatabaseConfigured() {
  return Boolean(process.env.MONGODB_URI) && !isLocalDemoMode();
}
